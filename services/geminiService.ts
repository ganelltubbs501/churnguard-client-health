import { GoogleGenAI, Type } from "@google/genai";
import { LRUCache } from 'lru-cache';
import { Client, ClientEvent } from "../types";
import { telemetry } from "./telemetry";

class GeminiService {
  private apiKey: string | undefined;
  private cache: LRUCache<string, string>;
  private rateLimitDelay = 1000; // ms
  private lastRequestTime = 0;

  constructor() {
    // Support both GEMINI_API_KEY (preferred per new guidelines) and API_KEY (platform default)
    this.apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    this.cache = new LRUCache({ max: 50, ttl: 3600000 }); // 1 hour TTL
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateCacheKey(prompt: string): string {
    return `gemini_${btoa(encodeURIComponent(prompt)).slice(0, 50)}`;
  }

  private getClient(): GoogleGenAI {
      if (!this.apiKey) {
          const msg = "Gemini API Key is missing. Features will be simulated.";
          console.warn(msg);
          throw new Error("API Key missing");
      }
      return new GoogleGenAI({ apiKey: this.apiKey });
  }

  async analyzeSentiment(text: string): Promise<number> {
    if (!this.apiKey) return (Math.random() * 2) - 1; 

    const prompt = `Analyze sentiment (-1.0 to 1.0) of: "${text}"`;
    const cacheKey = this.generateCacheKey(prompt);

    if (this.cache.has(cacheKey)) {
        return parseFloat(this.cache.get(cacheKey)!);
    }

    try {
        const response = await this.callGeminiWithRetry(prompt, true); 
        const json = JSON.parse(response);
        const sentiment = json.sentiment || 0;
        this.cache.set(cacheKey, sentiment.toString());
        return sentiment;
    } catch (e) {
        telemetry.logError(e as Error, { context: 'analyzeSentiment', text });
        return 0;
    }
  }

  async generateOutreachMessage(client: Client, topRisk: string, playbook: string): Promise<string> {
    if (!this.apiKey) return "Simulated outreach message due to missing API Key. Please set GEMINI_API_KEY.";

    const prompt = `
      You are a Customer Success Manager. 
      Client: ${client.name} (${client.company}) - Segment: ${client.segment}.
      Primary Risk: ${topRisk}.
      Selected Playbook: ${playbook}.
      
      Write a short (under 100 words), personalized email body.
      Tone: Helpful, Professional, Relationship-focused.
      Goal: Execute the ${playbook} strategy to address the ${topRisk} risk.
      Do not mention "health score" or "algorithm".
    `;
    
    const cacheKey = this.generateCacheKey(prompt);
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey)!;

    try {
        const msg = await this.callGeminiWithRetry(prompt, false);
        this.cache.set(cacheKey, msg);
        return msg;
    } catch (e: any) {
        telemetry.logError(e as Error, { context: 'generateOutreachMessage', client: client.id });
        if (e.message.includes("Rate limit")) {
          throw e; // Propagate rate limit specifically
        }
        return "Could not generate message at this time.";
    }
  }

  private async callGeminiWithRetry(prompt: string, expectJson: boolean, maxRetries = 3): Promise<string> {
      const ai = this.getClient();
      
      for (let i = 0; i < maxRetries; i++) {
          try {
              const now = Date.now();
              const timeSinceLast = now - this.lastRequestTime;
              if (timeSinceLast < this.rateLimitDelay) {
                  await this.sleep(this.rateLimitDelay - timeSinceLast);
              }
              this.lastRequestTime = Date.now();

              const config: any = {};
              if (expectJson) {
                  config.responseMimeType = "application/json";
                  config.responseSchema = {
                      type: Type.OBJECT,
                      properties: { sentiment: { type: Type.NUMBER } }
                  };
              }

              const response = await ai.models.generateContent({
                  model: 'gemini-3-flash-preview',
                  contents: prompt,
                  config
              });

              return response.text || "";
          } catch (error: any) {
              const isRateLimit = error.message?.includes('429') || error.message?.includes('quota');
              
              if (isRateLimit) {
                 if (i === maxRetries - 1) {
                   throw new Error("Rate limit exceeded. Please try again later.");
                 }
                 // Exponential backoff
                 await this.sleep(Math.pow(2, i + 1) * 1000);
                 continue;
              }

              if (i === maxRetries - 1) throw error;
              throw error; // Don't retry non-transient errors blindly
          }
      }
      throw new Error("Failed after retries");
  }
}

export const geminiService = new GeminiService();