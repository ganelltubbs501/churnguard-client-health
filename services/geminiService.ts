import { GoogleGenAI, Type } from "@google/genai";
import { RiskBreakdown, Client } from "../types";

// NOTE: In a real production app, this would be backend-side.
// The user must provide their key via environment variable or context.
// For this demo, we assume process.env.API_KEY is available or prompt user.

export const generateOutreachMessage = async (
  client: Client,
  topRiskFactors: string[]
): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key missing. Please set process.env.API_KEY or configure it.";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    You are a Customer Success Manager. 
    Client: ${client.name} (${client.company}) - Segment: ${client.segment}.
    
    The client's health score has dropped to ${client.healthScore}.
    The top risk factors detected by our system are: ${topRiskFactors.join(', ')}.
    
    Write a short, personalized, and empathetic outreach email (subject and body) to the client.
    Do not mention the "health score" explicitly to the client. Focus on the issues detected (e.g., if they stopped using features, ask if they need training. If they are canceling meetings, check in on their schedule).
    Keep it under 150 words.
    Format:
    Subject: [Subject Line]
    
    [Body]
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Could not generate message.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating outreach message. Please check API Key.";
  }
};

export const analyzeSentiment = async (text: string): Promise<number> => {
   if (!process.env.API_KEY) {
    console.warn("No API Key, returning random sentiment");
    return Math.random() * 2 - 1; // Mock for demo if no key
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Analyze the sentiment of the following support ticket text. 
    Return a single number between -1.0 (very negative) and 1.0 (very positive).
    
    Text: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: { type: Type.NUMBER },
          },
        },
      }
    });
    
    const json = JSON.parse(response.text || "{}");
    return json.sentiment || 0;
  } catch (error) {
    console.error("Sentiment Analysis Error:", error);
    return 0;
  }
};
