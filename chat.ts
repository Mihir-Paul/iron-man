import { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from "@google/genai";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { prompt, history, files } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
  }

  try {
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const isComplex = (prompt?.length || 0) > 500 || (files?.length || 0) > 0;
    const modelName = isComplex ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
    
    const model = genAI.models.get({ model: modelName });

    const parts: any[] = (files || []).map((f: any) => ({
      inlineData: {
        data: f.data.split(',')[1] || f.data,
        mimeType: f.mimeType
      }
    }));
    parts.push({ text: prompt });

    const result = await model.generateContent({
      contents: [
        ...(history || []),
        { role: "user", parts }
      ],
      config: {
        systemInstruction: "You are JARVIS, a sophisticated AI assistant. Professional, efficient, slightly witty. Use clean text. IMPORTANT: Backend processed via Vercel Serverless.",
        tools: [{ googleSearch: {} }] // Default to search for backend queries
      }
    });

    const response = await result.response;
    const text = response.text();

    const candidates = response.candidates?.[0];

    return res.status(200).json({ 
      text, 
      candidates: response.candidates,
      groundingMetadata: candidates?.groundingMetadata || null
    });
  } catch (error: any) {
    console.error("API Chat Error:", error);
    return res.status(500).json({ error: error.message });
  }
}
