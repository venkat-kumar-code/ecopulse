import { supabase } from './supabase';

export interface SyncedBadge {
  id: string;
  earnedAt: string;
  badge: {
    id: string;
    name: string;
    description: string;
    category?: string;
    level?: number;
  };
}

interface DefRow {
  id: string;
  name: string;
  description: string;
  category: string;
  level: number;
  threshold_value: number;
  metric_key: string;
}

/**
 * Evaluates all active achievement milestones against the user's real Supabase stats,
 * persists any newly earned badges into `user_achievements` (idempotent via UNIQUE constraint),
 * and returns the user's earned badges list.
 */
export async function syncAndLoadUserBadges(userId: string): Promise<{
  badges: SyncedBadge[];
  newlyUnlocked: string[];
}> {
  if (!supabase || !userId) return { badges: [], newlyUnlocked: [] };

  const [defsRes, earnedRes, actRes, streakRes, commRes] = await Promise.all([
    supabase
      .from('achievement_definitions')
      .select('id, name, description, category, level, threshold_value, metric_key')
      .eq('active', true)
      .order('display_order', { ascending: true }),
    supabase
      .from('user_achievements')
      .select('id, achievement_definition_id, earned_at')
      .eq('user_id', userId),
    supabase
      .from('activities')
      .select('co2e_kg_estimate, water_litres_saved, waste_kg_avoided')
      .eq('user_id', userId),
    supabase
      .from('streak_records')
      .select('current_streak, longest_streak')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('community_memberships')
      .select('id')
      .eq('user_id', userId),
  ]);

  if (defsRes.error) throw new Error(defsRes.error.message);

  const defs = (defsRes.data ?? []) as DefRow[];
  const acts = actRes.data ?? [];

  const metrics: Record<string, number> = {
    co2e_kg: Number(acts.reduce((s, a) => s + Number(a.co2e_kg_estimate ?? 0), 0).toFixed(2)),
    water_litres: Math.round(acts.reduce((s, a) => s + Number(a.water_litres_saved ?? 0), 0)),
    waste_kg: Number(acts.reduce((s, a) => s + Number(a.waste_kg_avoided ?? 0), 0).toFixed(2)),
    activity_count: acts.length,
    streak_days: Math.max(Number(streakRes.data?.current_streak ?? 0), Number(streakRes.data?.longest_streak ?? 0)),
    community_count: (commRes.data ?? []).length,
  };

  const defMap = new Map<string, DefRow>(defs.map((d) => [d.id, d]));
  const earnedRows = [...(earnedRes.data ?? [])] as Array<{
    id: string;
    achievement_definition_id: string;
    earned_at: string;
  }>;
  const earnedIds = new Set(earnedRows.map((r) => r.achievement_definition_id));
  const newlyUnlocked: string[] = [];

  for (const def of defs) {
    const val = metrics[def.metric_key] ?? 0;
    if (val >= Number(def.threshold_value) && !earnedIds.has(def.id)) {
      const { data: inserted, error: insErr } = await supabase
        .from('user_achievements')
        .insert({
          user_id: userId,
          achievement_definition_id: def.id,
          progress_snapshot: val,
        })
        .select('id, achievement_definition_id, earned_at')
        .maybeSingle();

      if (!insErr && inserted) {
        earnedRows.push(inserted);
        earnedIds.add(def.id);
        newlyUnlocked.push(def.name);
      }
    }
  }

  const badges: SyncedBadge[] = earnedRows
    .map((row) => {
      const def = defMap.get(row.achievement_definition_id);
      if (!def) return null;
      return {
        id: row.id || row.achievement_definition_id,
        earnedAt: row.earned_at,
        badge: {
          id: def.id,
          name: def.name,
          description: def.description,
          category: def.category,
          level: def.level,
        },
      };
    })
    .filter((b): b is NonNullable<typeof b> => b !== null)
    .sort((a, b) => new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime());

  return { badges, newlyUnlocked };
}

