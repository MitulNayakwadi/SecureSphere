import { GoogleGenAI } from "@google/genai";

// Vite exposes VITE_* vars via import.meta.env; vite.config also defines process.env.GEMINI_API_KEY
const apiKey =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' && (process.env as any).GEMINI_API_KEY) ||
  '';

if (!apiKey) {
  console.error('[Gemini] ⚠️  No API key found. Set VITE_GEMINI_API_KEY in .env');
}

export const ai = new GoogleGenAI({ apiKey });

export const GEMINI_MODEL = 'gemini-2.0-flash';
