
export interface GameState {
  economy: number;
  military: number;
  approval: number;
  trust: number;
  media: string;
  days: number;
  budget: number;
  stability: number;
  politicalCapital: number;
}

export interface NationalEvent {
  id: string;
  title: string;
  description: string;
  options: EventOption[];
  category: 'Military' | 'Economy' | 'Domestic' | 'International';
}

export interface EventOption {
  label: string;
  consequence: string;
  effects: Partial<GameState>;
  pcCost?: number;
}

export interface TimelineEntry {
  day: number;
  event: string;
  decision: string;
}

export enum GameStage {
  CINEMATIC = 'CINEMATIC',
  DASHBOARD = 'DASHBOARD',
  SPEECH = 'SPEECH',
  MILITARY = 'MILITARY',
  ENDGAME = 'ENDGAME'
}
