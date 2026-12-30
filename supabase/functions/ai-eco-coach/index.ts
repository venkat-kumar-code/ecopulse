// Supabase Edge Function: Production-hardened Gemini AI Eco Coach proxy
// Designed for free-tier Gemini API keys serving 500-1,000 users.
// Deploy with: npx supabase functions deploy ai-eco-coach --remote=YOUR_PROJECT_REF --yes

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
const MAX_MESSAGE_CHARS = 500;
const MAX_BODY_BYTES = 16384;
const MAX_REQS_PER_MINUTE = 4;
const MAX_REQS_PER_DAY = 25;

// Optional service-role client for persistent cross-isolate rate limiting
const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const adminClient = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })
  : null;

// Lightweight per-isolate rate limiter (zero extra DB calls per request)
const rateBuckets = new Map<string, { minStart: number; minCount: number; dayKey: string; dayCount: number }>();

function getCallerKey(req: Request): string {
  const auth = req.headers.get('authorization') ?? '';
  if (auth.startsWith('Bearer ')) {
    const token = auth.slice(7);
    const parts = token.split('.');
    if (parts.length === 3) {
      try {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (typeof payload?.sub === 'string' && payload.sub) {
          return `u:${payload.sub}`;
        }
      } catch {
        // fallback to IP
      }
    }
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon';
  return `ip:${ip}`;
}

function checkRateLimit(callerKey: string): { allowed: boolean; reason?: string; retryAfter?: number } {
  const now = Date.now();
  const dayKey = new Date(now).toISOString().slice(0, 10);
  const entry = rateBuckets.get(callerKey) ?? { minStart: now, minCount: 0, dayKey, dayCount: 0 };

  if (now - entry.minStart >= 60_000) {
    entry.minStart = now;
    entry.minCount = 0;
  }
  if (entry.dayKey !== dayKey) {
    entry.dayKey = dayKey;
    entry.dayCount = 0;
  }

  if (entry.minCount >= MAX_REQS_PER_MINUTE) {
    const retryAfter = Math.max(1, Math.ceil((60_000 - (now - entry.minStart)) / 1000));
    return {
      allowed: false,
      reason: `Please wait ${retryAfter}s before sending another AI request (limit: ${MAX_REQS_PER_MINUTE}/min).`,
      retryAfter,
    };
  }
  if (entry.dayCount >= MAX_REQS_PER_DAY) {
    return {
      allowed: false,
      reason: `You have reached today's AI limit (${MAX_REQS_PER_DAY} requests/day). Try again tomorrow or use Quick Manual Log!`,
      retryAfter: 3600,
    };
  }

  entry.minCount += 1;
  entry.dayCount += 1;
  rateBuckets.set(callerKey, entry);

  // Prevent unbounded memory growth on long-lived isolates
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets) {
      if (v.dayKey !== dayKey) rateBuckets.delete(k);
    }
  }

  return { allowed: true };
}

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', ...extraHeaders },
  });
}

function sanitizeGeminiError(raw: string): string {
  return raw.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]').slice(0, 220);
}

// Local fallback parser so "Log with AI" keeps working even if Gemini free-tier quota is temporarily hit
function fallbackAnalyze(text: string) {
  const lower = text.toLowerCase();
  const numMatch = text.match(/(\d+(?:\.\d+)?)/);
  const quantity = numMatch ? Number(numMatch[1]) : 1;

  if (/\b(cycl|bike|bik|walk|bus|train|metro|transit|carpool|ev)\b/.test(lower)) {
    return {
      category: 'transport',
      activity: text.slice(0, 60),
      quantity,
      unit: 'km',
      baseline: 'petrol vehicle',
      factorKey: lower.includes('walk') ? 'walk_instead_of_car' : lower.includes('bus') || lower.includes('train') || lower.includes('metro') ? 'public_transit' : 'cycle_instead_of_car',
      missing_information: numMatch ? [] : ['Please confirm the distance in km.'],
      sdgs: [11, 13],
      message: 'Parsed locally while AI is busy — please review the details before saving.',
    };
  }
  if (/\b(water|shower|tap|rain|leak|bucket)\b/.test(lower)) {
    return {
      category: 'water',
      activity: text.slice(0, 60),
      quantity,
      unit: 'litres',
      baseline: 'regular water use',
      factorKey: null,
      missing_information: numMatch ? [] : ['Please confirm the amount saved.'],
      sdgs: [6, 12],
      message: 'Parsed locally while AI is busy — please review the details before saving.',
    };
  }
  if (/\b(recycl|plastic|compost|reus|bottle|bag|waste|trash)\b/.test(lower)) {
    return {
      category: 'waste',
      activity: text.slice(0, 60),
      quantity,
      unit: 'items',
      baseline: 'single-use waste',
      factorKey: null,
      missing_information: [],
      sdgs: [12],
      message: 'Parsed locally while AI is busy — please review the details before saving.',
    };
  }
  if (/\b(solar|light|led|unplug|ac|energy|electric|power)\b/.test(lower)) {
    return {
      category: 'energy',
      activity: text.slice(0, 60),
      quantity,
      unit: 'hours',
      baseline: 'grid electricity',
      factorKey: null,
      missing_information: [],
      sdgs: [7, 13],
      message: 'Parsed locally while AI is busy — please review the details before saving.',
    };
  }
  if (/\b(plant|vegan|veg|meatless|meal|food|local)\b/.test(lower)) {
    return {
      category: 'food',
      activity: text.slice(0, 60),
      quantity,
      unit: 'meals',
      baseline: 'meat-based meal',
      factorKey: null,
      missing_information: [],
      sdgs: [2, 12, 13],
      message: 'Parsed locally while AI is busy — please review the details before saving.',
    };
  }

  return {
    category: 'nature',
    activity: text.slice(0, 60),
    quantity,
    unit: 'times',
    baseline: '',
    factorKey: null,
    missing_information: ['Please pick the closest category/unit before saving.'],
    sdgs: [13, 15],
    message: 'Parsed locally while AI is busy — please review the details before saving.',
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const rawKey = Deno.env.get('GEMINI_API_KEY') ?? '';
    const apiKey = rawKey.trim().replace(/^["']|["']$/g, '');
    if (!apiKey) {
      return jsonResponse(
        { error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.' },
        503
      );
    }

    // Protect Deno isolate from oversized JSON payloads
    const contentLength = Number(req.headers.get('content-length') ?? 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload is too large.' }, 413);
    }

    const callerKey = getCallerKey(req);
    // Fast L1 in-memory rate limit
    const limit = checkRateLimit(callerKey);
    if (!limit.allowed) {
      return jsonResponse(
        { error: limit.reason },
        429,
        limit.retryAfter ? { 'Retry-After': String(limit.retryAfter) } : {}
      );
    }

    // Persistent L2 DB rate limit shared across all Edge Function isolates
    if (adminClient) {
      try {
        const { data: dbLimit } = await adminClient.rpc('check_ai_rate_limit', {
          p_caller_key: callerKey,
          p_per_minute: MAX_REQS_PER_MINUTE,
          p_per_day: MAX_REQS_PER_DAY,
        });
        const row = Array.isArray(dbLimit) ? dbLimit[0] : dbLimit;
        if (row && row.allowed === false) {
          return jsonResponse(
            { error: row.reason || 'Rate limit reached. Please wait a moment and try again.' },
            429,
            row.retry_after ? { 'Retry-After': String(row.retry_after) } : {}
          );
        }
      } catch (rlErr) {
        // Never crash the request if rate-limit RPC is momentarily unreachable
        console.error('[ai-eco-coach] persistent rate limit check failed:', rlErr);
      }
    }

    let body: {
      mode?: unknown;
      message?: unknown;
      text?: unknown;
      recentActivities?: unknown;
      availableFactors?: unknown;
    };
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const isAnalyzeMode = body.mode === 'analyze';
    const rawMessage = isAnalyzeMode
      ? (typeof body.text === 'string' ? body.text.trim() : '')
      : (typeof body.message === 'string' ? body.message.trim() : '');

    if (!rawMessage) {
      return jsonResponse(
        { error: isAnalyzeMode ? 'Describe the sustainable activity you completed.' : 'Enter a valid sustainability message.' },
        400
      );
    }

    const message = rawMessage.slice(0, MAX_MESSAGE_CHARS);

    const recentActivities =
      typeof body.recentActivities === 'string' && body.recentActivities.trim()
        ? body.recentActivities.trim().slice(0, 1200)
        : 'None logged yet.';

    const factorsText =
      isAnalyzeMode && typeof body.availableFactors === 'string' && body.availableFactors.trim()
        ? body.availableFactors.trim().slice(0, 2500)
        : '';

    const prompt = isAnalyzeMode
      ? `Parse this eco activity into JSON.
Factors:
${factorsText || 'None.'}
Exact JSON keys: {"category":"transport"|"water"|"waste"|"energy"|"food"|"nature","activity":string,"quantity":number|null,"unit":string,"baseline":string,"factorKey":string|null,"missing_information":string[],"sdgs":number[],"message":string}
Activity: ${message}`
      : `You are EcoPulse AI Eco Coach (concise, practical).
Recent user activities: ${recentActivities}
If none listed, do not claim you analyzed personal data.
JSON only: {"reply":string,"suggestedAction":string,"relatedSdgs":number[]}
Message: ${message}`;

    let lastStatus = 502;
    let lastError = 'AI service temporarily unavailable.';
    let sawRateLimit = false;

    for (const model of MODELS) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 16000);

      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                maxOutputTokens: 320,
              },
            }),
          }
        );

        clearTimeout(timeout);

        if (geminiRes.ok) {
          const payload = await geminiRes.json();
          const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          const cleaned = rawText
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();

          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(cleaned);
          } catch {
            if (isAnalyzeMode) return jsonResponse(fallbackAnalyze(message));
            return jsonResponse({
              reply: cleaned || 'Try logging one small sustainable habit today to build momentum.',
              suggestedAction: 'Log one eco-friendly action in EcoPulse today.',
              relatedSdgs: [13],
            });
          }

          if (isAnalyzeMode) {
            const validCategories = ['transport', 'water', 'waste', 'energy', 'food', 'nature'];
            const cat = typeof parsed.category === 'string' && validCategories.includes(parsed.category)
              ? parsed.category
              : 'nature';
            const qty = typeof parsed.quantity === 'number' && Number.isFinite(parsed.quantity) && parsed.quantity > 0
              ? parsed.quantity
              : null;
            return jsonResponse({
              category: cat,
              activity: typeof parsed.activity === 'string' && parsed.activity.trim()
                ? parsed.activity.trim()
                : message.slice(0, 60),
              quantity: qty,
              unit: typeof parsed.unit === 'string' && parsed.unit.trim() ? parsed.unit.trim() : 'times',
              baseline: typeof parsed.baseline === 'string' ? parsed.baseline.trim() : '',
              factorKey: typeof parsed.factorKey === 'string' && parsed.factorKey.trim() ? parsed.factorKey.trim() : null,
              missing_information: Array.isArray(parsed.missing_information)
                ? parsed.missing_information.filter((x): x is string => typeof x === 'string')
                : (qty === null ? ['quantity'] : []),
              sdgs: Array.isArray(parsed.sdgs)
                ? parsed.sdgs.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 17)
                : [13],
              message: typeof parsed.message === 'string' && parsed.message.trim()
                ? parsed.message.trim()
                : 'Great sustainable action! Please verify the details below.',
            });
          }

          return jsonResponse({
            reply: typeof parsed.reply === 'string' && parsed.reply.trim()
              ? parsed.reply.trim()
              : 'Keep up your sustainable habits — every small action adds up.',
            suggestedAction: typeof parsed.suggestedAction === 'string'
              ? parsed.suggestedAction.trim()
              : '',
            relatedSdgs: Array.isArray(parsed.relatedSdgs)
              ? parsed.relatedSdgs
                  .map((n) => Number(n))
                  .filter((n) => Number.isInteger(n) && n >= 1 && n <= 17)
              : [13],
          });
        }

        const errText = await geminiRes.text();
        let reason = '';
        try {
          const errJson = JSON.parse(errText);
          reason = errJson?.error?.message || errJson?.error?.status || '';
        } catch {
          reason = errText;
        }
        const safeReason = sanitizeGeminiError(reason);
        console.error(`[ai-eco-coach] ${model} failed (${geminiRes.status}):`, safeReason);

        lastStatus = geminiRes.status;
        if (geminiRes.status === 429 || geminiRes.status === 503) {
          // Don't break — try the next model which has separate capacity/quota
          sawRateLimit = true;
          lastError = geminiRes.status === 503
            ? 'AI servers are temporarily busy right now. Please try again in a few seconds.'
            : 'AI is busy right now due to free-tier limits. Please wait a minute and try again.';
          continue;
        }
        if (geminiRes.status === 401 || geminiRes.status === 403) {
          lastError = `Gemini API authentication failed (${geminiRes.status}): ${safeReason || 'check GEMINI_API_KEY in Supabase secrets.'}`;
          break;
        }
        if (geminiRes.status === 400 && /api[_ ]?key/i.test(safeReason)) {
          lastError = `Invalid GEMINI_API_KEY in Supabase secrets: ${safeReason}`;
          break;
        }
        lastError = `AI model ${model} returned status ${geminiRes.status}${safeReason ? `: ${safeReason}` : '.'}`;
      } catch (err) {
        clearTimeout(timeout);
        if (err instanceof DOMException && err.name === 'AbortError') {
          lastStatus = 504;
          sawRateLimit = true;
          lastError = 'AI request timed out while Google servers are busy. Please try again.';
        } else {
          lastStatus = 502;
          lastError = 'Could not reach the Gemini API. Please try again.';
        }
      }
    }

    // Graceful degradation for Log with AI when free-tier quota is exhausted
    if (isAnalyzeMode && sawRateLimit) {
      return jsonResponse(fallbackAnalyze(message));
    }

    return jsonResponse(
      { error: lastError },
      sawRateLimit ? 429 : lastStatus === 504 ? 504 : 502
    );
  } catch (err) {
    console.error('[ai-eco-coach] unexpected error:', err);
    return jsonResponse({ error: 'AI Eco Coach could not respond right now.' }, 502);
  }
});
