import { useState } from 'react';
import { geminiService } from '../services/geminiService';
import { Client } from '../types';

export function useGeminiAnalysis() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateMessage = async (client: Client, risk: string, playbook: string) => {
    try {
      setLoading(true);
      setError(null);
      return await geminiService.generateOutreachMessage(client, risk, playbook);
    } catch (err: any) {
      setError(err.message || 'Failed to generate message');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const analyzeTextSentiment = async (text: string) => {
      try {
          return await geminiService.analyzeSentiment(text);
      } catch (err) {
          console.error(err);
          return 0;
      }
  };

  return { loading, error, generateMessage, analyzeTextSentiment };
}