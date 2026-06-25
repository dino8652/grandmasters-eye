export interface EngineState {
  isReady: boolean;
  isAnalyzing: boolean;
  currentFEN: string;
  evaluation: number;
  mateIn?: number;
  bestLines: AnalysisLine[];
  depth: number;
  nodes: number;
  nps: number;
  hashfull: number;
  tbhits: number;
  multipv: number;
  targetDepth: number;
}

export interface AnalysisLine {
  pv: string[];
  eval: number;
  mateIn?: number;
  depth: number;
  multipv: number;
}

export const DEFAULT_ENGINE_CONFIG = {
  multiPV: 3,
  depth: 20,
  hash: 128,
  threads: 1,
  skillLevel: 20,
};
