
import { GoogleGenAI, Type } from "@google/genai";
import { GameState, NationalEvent } from "../types";

export interface MediaSnippet {
  headline: string;
  source: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
}

export const generateMediaSnippets = async (state: GameState): Promise<MediaSnippet[]> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate 4 short news headlines/media snippets for a nation with these stats:
        - Economy: ${state.economy}%
        - Military: ${state.military}%
        - Approval: ${state.approval}%
        - Stability: ${state.stability}%
        
        Sources should vary (e.g., 'The State Daily', 'Underground Radio', 'Global Finance', 'Citizen Feed').
        The tone must reflect the current stats. If stability is low, make them chaotic.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              source: { type: Type.STRING },
              sentiment: { type: Type.STRING, enum: ['Positive', 'Negative', 'Neutral'] }
            },
            required: ["headline", "source", "sentiment"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Media generation failed:", error);
    return [];
  }
};

export const generateNationalEvent = async (state: GameState): Promise<NationalEvent | null> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are the Lead Narrative Engine for a presidential simulator. 
        Current National Status:
        - Economy: ${state.economy}%
        - Military: ${state.military}%
        - Public Approval: ${state.approval}%
        - Stability: ${state.stability}%

        Generate a high-stakes, realistic national crisis. 
        
        CRITICAL CATEGORIZATION RULES:
        Every event MUST be assigned exactly one of these four categories:
        1. 'Military': Conflicts, border security, defense spending, or coups.
        2. 'Economy': Inflation, market crashes, trade deals, or labor strikes.
        3. 'Domestic': Civil unrest, healthcare, infrastructure, or social policy.
        4. 'International': Diplomacy, espionage, global treaties, or foreign aid.

        The description should be professional, urgent, and atmospheric. 
        Provide 2-3 distinct options with meaningful numerical effects on the nation's stats.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { 
              type: Type.STRING, 
              description: "Must be exactly one of: 'Military', 'Economy', 'Domestic', 'International'" 
            },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  consequence: { type: Type.STRING },
                  effects: {
                    type: Type.OBJECT,
                    properties: {
                      economy: { type: Type.NUMBER },
                      military: { type: Type.NUMBER },
                      approval: { type: Type.NUMBER },
                      trust: { type: Type.NUMBER },
                      stability: { type: Type.NUMBER }
                    }
                  }
                }
              }
            }
          },
          required: ["id", "title", "description", "options", "category"]
        }
      }
    });

    if (!response.text) return null;
    const event = JSON.parse(response.text.trim());
    const validCategories = ['Military', 'Economy', 'Domestic', 'International'];
    const rawCategory = event.category || '';
    const normalizedCategory = validCategories.find(
      cat => cat.toLowerCase() === rawCategory.trim().toLowerCase()
    );
    event.category = normalizedCategory || 'Domestic'; 
    return event;
  } catch (error) {
    console.error("Gemini event generation failed:", error);
    return null;
  }
};

export const generateSpeech = async (bullets: string, tone: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Write a presidential speech in a ${tone} tone based on these points: ${bullets}. Make it powerful, dramatic, and atmospheric. 4-6 sentences.`,
    });
    return response.text || "Citizens, we stand at a crossroads...";
  } catch (error) {
    console.error("Speech generation failed:", error);
    return "My fellow citizens, we are currently experiencing a communications blackout. Stay strong.";
  }
};

export const generateCinematicPrompt = async (): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "Create a short, dramatic prompt for a video generation model (Veo) that depicts a nation on the brink of collapse, high-stakes political tension, or a global crisis. Keep it under 30 words.",
    });
    return response.text || "A cinematic scene of a modern capital city under a red alarm, smoke rising from government buildings, digital glitch effects, hyper-realistic disaster footage.";
  } catch (error) {
    console.error("Cinematic prompt generation failed:", error);
    return "A dramatic cinematic landscape of a nation in turmoil, intense lighting, realistic news footage style.";
  }
};
