
export enum BancaType {
  RIO = 'RIO (RJ)',
  FED = 'FEDERAL',
  LOOK = 'LOOK (GO)',
  NAC = 'NACIONAL'
}

// Single draw entry
export interface DrawResult {
  id: string; // Unique ID for React lists
  schedule: string; // e.g., "PTM", "11:30"
  numbers: [string, string, string, string, string];
}

export interface SearchSource {
  title: string;
  uri: string;
}

export interface DailyDrawResult {
  draws: DrawResult[];
  date: string;
  sources: SearchSource[];
}

export interface Prediction {
  group: number;
  animal: string;
  tens: string;
  reasoning: string;
}

export interface PredictionResponse {
  nextSchedule: string;
  luckyTip: string;
  predictions: Prediction[];
}

export interface BichoGeneralResult {
  banca: string; // "Rio", "Look", "Nacional", etc.
  draws: {
    schedule: string; // "11:00", "PTM"
    numbers: string[]; // Array of 5 numbers
  }[];
}