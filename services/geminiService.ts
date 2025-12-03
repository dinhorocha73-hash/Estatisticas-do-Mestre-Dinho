
import { GoogleGenAI, Type, Schema } from '@google/genai';
import { BancaType, PredictionResponse, DailyDrawResult, SearchSource, DrawResult, BichoGeneralResult } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Prediction Model (Reasoning & JSON)
const PREDICTION_MODEL = 'gemini-2.5-flash';
// Search Model (Search capabilities)
const SEARCH_MODEL = 'gemini-2.5-flash';

const predictionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    nextSchedule: {
      type: Type.STRING,
      description: "The name of the next upcoming draw schedule being predicted (e.g. 'PTV 16:30').",
    },
    luckyTip: {
      type: Type.STRING,
      description: "A short, mystical, encouraging lucky phrase or proverb related to luck.",
    },
    predictions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          group: { type: Type.INTEGER, description: "The animal group number (1-25)." },
          animal: { type: Type.STRING, description: "The name of the animal." },
          tens: { type: Type.STRING, description: "A string of 4 tens (e.g. '01 - 02 - 03 - 04')." },
          reasoning: { type: Type.STRING, description: "A brief numerological reason for this prediction based on the sequence of today's draws." },
        },
        required: ["group", "animal", "tens", "reasoning"],
      },
    },
  },
  required: ["nextSchedule", "luckyTip", "predictions"],
};

// Helper to format YYYY-MM-DD to DD/MM/YYYY
const formatDateForPrompt = (dateStr?: string): string => {
  if (!dateStr) return new Date().toLocaleDateString('pt-BR');
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
};

export const fetchDailyResults = async (banca: BancaType, dateStr?: string): Promise<DailyDrawResult> => {
  try {
    const targetDate = formatDateForPrompt(dateStr);
    
    // 1. Search for the results
    const response = await ai.models.generateContent({
      model: SEARCH_MODEL,
      contents: `Find ALL available draw results for 'Jogo do Bicho' banca '${banca}' for the date: ${targetDate}.
      I need a list of all draws that happened on ${targetDate}.
      For each draw, extract the schedule name/time and the 5 numbers (1st to 5th prize).
      
      Return a VALID JSON string in the following format. Do not use Markdown code blocks.
      {
        "draws": [
          {
            "schedule": "PTM 11:30",
            "numbers": ["1234", "5678", "9012", "3456", "7890"]
          }
        ],
        "date": "${targetDate}"
      }
      
      If no results are found for this date, return an empty array for "draws".
      Ensure numbers are 4 digits (pad with leading zeros).`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    // 2. Extract sources from grounding metadata
    const sources: SearchSource[] = [];
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      response.candidates[0].groundingMetadata.groundingChunks.forEach((chunk) => {
        if (chunk.web?.uri && chunk.web?.title) {
          sources.push({
            title: chunk.web.title,
            uri: chunk.web.uri,
          });
        }
      });
    }

    // 3. Parse the JSON text
    let text = response.text || '';
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch (e) {
        // Fallback if model returns text instead of JSON
        console.warn("JSON parse failed, returning empty", text);
        return { draws: [], date: targetDate, sources };
    }

    // Add IDs to draws for React rendering
    const drawsWithIds = (parsed.draws || []).map((d: any) => ({
      ...d,
      id: Math.random().toString(36).substr(2, 9),
      numbers: d.numbers.map((n: any) => String(n).padStart(4, '0'))
    })) as DrawResult[];

    return {
      draws: drawsWithIds,
      date: parsed.date || targetDate,
      sources: sources,
    };

  } catch (error) {
    console.error("Error fetching draws:", error);
    throw new Error("Could not automatically retrieve the results. Please enter them manually.");
  }
};

export const generatePrediction = async (banca: BancaType, draws: DrawResult[]): Promise<PredictionResponse> => {
  try {
    if (draws.length === 0) {
      throw new Error("No results provided to analyze. Please add at least one draw.");
    }

    const drawsText = draws.map(d => 
      `Schedule: ${d.schedule}
       Numbers: ${d.numbers.join(', ')}`
    ).join('\n---\n');

    const prompt = `
      As an expert in numerology and probability for the Brazilian 'Jogo do Bicho', analyze the following sequence of results for the banca ${banca}:
      
      ${drawsText}

      Analyze the flow of the draws (puxadas).
      Identify patterns in the thousands, groups, and animals appearing in this sequence.
      Predict 3 potential animals for the NEXT immediate schedule (e.g. if PTM is done, predict for PT).
      Specify which schedule you are predicting for.
      Provide a lucky tip and a reasoning for each animal.
    `;

    const response = await ai.models.generateContent({
      model: PREDICTION_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: predictionSchema,
      },
    });

    if (!response.text) {
      throw new Error("No prediction generated");
    }

    return JSON.parse(response.text) as PredictionResponse;

  } catch (error) {
    console.error("Error generating prediction:", error);
    throw new Error("Failed to consult the oracle. Please try again.");
  }
};

export const fetchBichoGeneralResults = async (dateStr?: string): Promise<BichoGeneralResult[]> => {
  try {
    const targetDate = formatDateForPrompt(dateStr);
    
    const response = await ai.models.generateContent({
      model: SEARCH_MODEL,
      contents: `Search for results for 'Jogo do Bicho' for the date: ${targetDate}.
      Look for results from:
      1. Rio de Janeiro (PTM, PT, PTV, PTN, COR)
      2. Look (Goiás)
      3. Nacional
      4. Bahia
      5. Lotece
      
      If results are not fully available for that date, provide what is available.
      
      Return a JSON array in this exact format:
      [
        {
          "banca": "Rio de Janeiro",
          "draws": [
             { "schedule": "PTM", "numbers": ["1234", "5678", "9012", "3456", "7890"] },
             { "schedule": "PT", "numbers": [...] }
          ]
        },
        {
          "banca": "Look Goiás",
          "draws": [...]
        }
      ]
      `,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      },
    });

    let text = response.text || '';
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      if (text.startsWith('[')) {
        return JSON.parse(text) as BichoGeneralResult[];
      }
    } catch (e) {
      console.warn("Failed to parse bicho general JSON", e);
    }
    return [];
  } catch (error) {
    console.error("Error fetching bicho general results:", error);
    throw new Error("Could not fetch general bicho results.");
  }
};