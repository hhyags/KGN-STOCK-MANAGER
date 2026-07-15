import { GoogleGenAI } from '@google/genai';

/**
 * Executes a text generation prompt using Gemini 2.5 Flash.
 */
export async function generateGeminiResponse(systemInstruction, userPrompt, contents = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is not configured in environment variables.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  const userParts = [{ text: userPrompt }];

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        ...contents,
        { role: 'user', parts: userParts }
      ],
      config: {
        systemInstruction,
        temperature: 0.4, // low temperature for accurate business data reports
        maxOutputTokens: 1024,
      }
    });

    return response.text;
  } catch (err) {
    console.error('Gemini API Request Error:', err);
    throw new Error('Gemini API communication failed: ' + (err.message || err));
  }
}
