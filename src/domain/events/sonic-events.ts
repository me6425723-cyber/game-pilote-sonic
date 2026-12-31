// Tipos específicos de telemetria de Sonic the Hedgehog 2 (Mega Drive).
// Reaproveita os tópicos comuns (`area_entered`, `level_started`, `level_completed`,
// `boss_engaged`) e adiciona eventos próprios sob `game/telemetry/*`.

export type SonicZoneId =
  | "emerald-hill-zone"
  | "chemical-plant-zone"
  | "aquatic-ruin-zone"
  | "casino-night-zone"
  | "hill-top-zone"
  | "mystic-cave-zone"
  | "oil-ocean-zone"
  | "metropolis-zone"
  | "sky-chase-zone"
  | "wing-fortress-zone"
  | "death-egg-zone"
  | "special-stage";

export interface CheckpointActivatedData {
  level: string;
  checkpoint: string;
  rings?: number;
}

export interface RingsCollectedData {
  level: string;
  delta: number;
  total: number;
}

export interface ChaosEmeraldCollectedData {
  emerald: string;
  source: string;
  total: number;
}

export const TOTAL_CHAOS_EMERALDS = 7;
export const SPECIAL_STAGE_MIN_RINGS = 50;
