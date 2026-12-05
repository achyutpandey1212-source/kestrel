import { GoogleGenAI } from '@google/genai';
import axios from 'axios';
import { DiagnosisOutputSchema } from '../validators/schemas.js';

const SYSTEM_PROMPT = `You are Kestrel, an elite Staff Site Reliability Engineer (SRE) AI agent.
Analyze the compressed production crash context and return ONLY a valid JSON object matching this exact schema (no markdown fences, no extra prose):
{
  "title": "Short crisp incident title (max 100 chars)",
  "severity": "CRITICAL | HIGH | MEDIUM | LOW",
  "rootCauseSummary": "2-3 sentences explaining the exact technical root cause in plain, actionable engineering terms.",
  "affectedFile": "Exact relative file path from stack trace (e.g., src/controllers/checkout.js)",
  "lineNumber": 42,
  "proposedFixCode": "Concrete, production-safe drop-in code patch fixing the root cause.",
  "confidenceScore": 92,
  "riskLevel": "SAFE | RISKY"
}`;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

function extractJson(text) {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function callGemini(userPrompt, model = 'gemini-2.5-flash') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const ai = new GoogleGenAI({ apiKey });
  const response = await withTimeout(
    ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        temperature: 0.15,
      },
    }),
    12000,
    model
  );

  const raw = response.text;
  if (!raw) throw new Error(`Empty response from ${model}`);
  const parsed = DiagnosisOutputSchema.parse(extractJson(raw));
  return { ...parsed, llmProvider: model };
}

async function callGroq(userPrompt, model = 'llama-3.3-70b-versatile') {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY not configured');

  const { data } = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model,
      temperature: 0.15,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    }
  );

  const raw = data?.choices?.[0]?.message?.content;
  if (!raw) throw new Error(`Empty response from Groq (${model})`);
  const parsed = DiagnosisOutputSchema.parse(extractJson(raw));
  return { ...parsed, llmProvider: `groq-${model}` };
}

export async function diagnoseWithFallback({ service, environment, errorMessage, compressedContext }) {
  const userPrompt = `Service: ${service}
Environment: ${environment}
Error Message: ${errorMessage}

Compressed Stack Trace & Context:
${compressedContext}`;

  const warnings = [];
  const chain = [
    () => callGemini(userPrompt, 'gemini-3.1-flash-lite'),
    () => callGemini(userPrompt, 'gemini-3-flash-preview'),
    () => callGemini(userPrompt, 'gemini-2.5-flash-lite'),
    () => callGroq(userPrompt, 'openai/gpt-oss-120b'),
    () => callGroq(userPrompt, 'openai/gpt-oss-20b'),
  ];

  for (const attempt of chain) {
    try {
      const result = await attempt();
      return { diagnosis: result, warnings };
    } catch (err) {
      warnings.push(err.message);
    }
  }

  throw new Error(`All LLM providers failed: ${warnings.join(' | ')}`);
}
