import { GoogleGenerativeAI } from '@google/generative-ai';
import { ENVIRONMENTAL_FACTORS } from './impactEngine.js';
import { SDG_LIST } from '../data/sdgs.js';

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function getModel() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  const client = new GoogleGenerativeAI(key);
  return client.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });
}

export interface AnalyzedActivity {
  category: 'transport' | 'water' | 'waste' | 'energy' | 'food' | 'nature';
  activity: string;
  quantity: number | null;
  unit: string;
  baseline: string;
  factorKey: string | null;
  missing_information: string[];
  sdgs: number[];
  message: string;
}

export async function analyzeActivityWithGemini(userText: string): Promise<AnalyzedActivity> {
  const model = getModel();
  const factorList = ENVIRONMENTAL_FACTORS.map((f) => `${f.key} (${f.label}, unit: ${f.unit})`).join('; ');

  const prompt = `You are EcoPulse's structured activity parser.
Extract the sustainable activity from the user's message. Do NOT invent environmental impact numbers (the backend calculates them).
Allowed categories: transport, water, waste, energy, food, nature.
Known factorKeys: ${factorList}. Pick the closest matching factorKey or null if none fits.
If quantity or critical context (like distance or count) is missing, set quantity to null and explain what is missing in missing_information.
Return ONLY valid JSON with keys:
{
  "category": "transport" | "water" | "waste" | "energy" | "food" | "nature",
  "activity": string,
  "quantity": number | null,
  "unit": string,
  "baseline": string,
  "factorKey": string | null,
  "missing_information": string[],
  "sdgs": number[],
  "message": string
}
User message: ${userText}`;

  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text()) as AnalyzedActivity;
}

export async function coachWithGemini(
  userMessage: string,
  recentActivitiesSummary: string
): Promise<{ reply: string; suggestedAction: string; relatedSdgs: number[] }> {
  const model = getModel();
  const prompt = `You are EcoPulse's practical, encouraging AI Eco Coach.
Base your response on the user's actual recent activities below. Do not invent impact statistics or claim unverified savings.
Recent user activities: ${recentActivitiesSummary || 'None logged yet.'}
Return ONLY valid JSON with keys:
{
  "reply": string,
  "suggestedAction": string,
  "relatedSdgs": number[]
}
User message: ${userMessage}`;

  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}

export async function explainSdgWithGemini(
  question: string,
  goalNumber?: number
): Promise<{ answer: string; relatedGoals: number[]; practicalAction: string }> {
  const model = getModel();
  const ref = goalNumber
    ? SDG_LIST.find((g) => g.number === goalNumber)
    : null;
  const contextText = ref
    ? `Reference SDG ${ref.number} (${ref.title}): ${ref.shortDesc} ${ref.simpleExplanation}`
    : SDG_LIST.map((g) => `SDG ${g.number}: ${g.title} - ${g.shortDesc}`).join('\n');

  const prompt = `You are EcoPulse's SDG Educator. Answer the user's question in clear, accessible language using the official UN SDG reference below.
Do NOT invent UN target numbers, statistics, or official policies.
Reference data:
${contextText}

Return ONLY valid JSON with keys:
{
  "answer": string,
  "relatedGoals": number[],
  "practicalAction": string
}
Question: ${question}`;

  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}

export async function generateCommunityReportWithGemini(stats: {
  communityName: string;
  totalActivities: number;
  co2eKgSaved: number;
  waterLitresSaved: number;
  wasteKgAvoided: number;
  topCategory: string;
  memberCount: number;
}): Promise<{ title: string; summary: string; highlights: string[]; disclaimer: string }> {
  const model = getModel();
  const prompt = `You are EcoPulse's Community Storyteller. Write an encouraging weekly impact summary using ONLY the exact database aggregates provided below.
Never fabricate numbers or achievements not present in the input. Always note that environmental figures are estimates.
Stats: ${JSON.stringify(stats)}
Return ONLY valid JSON with keys:
{
  "title": string,
  "summary": string,
  "highlights": string[],
  "disclaimer": string
}`;

  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}
