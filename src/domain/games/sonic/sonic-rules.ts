// Regras puras e determinísticas de Sonic the Hedgehog 2 (Mega Drive).
// Zero dependências de NestJS, zero imports ou IDs de outros jogos.

import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../../events/game-events.js";
import {
  SPECIAL_STAGE_MIN_RINGS,
  TOTAL_CHAOS_EMERALDS,
} from "../../events/sonic-events.js";
import {
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../../knowledge/knowledge-index.js";
import { type ProfileResult } from "../../profiler/infer-profile.js";
import { type ProgressionRecommendation } from "../../progression/progression-rules.js";

export const SONIC_GAME_ID = "sonic-the-hedgehog-2";
export const SONIC_WIKI_PREFIX = `openwiki/${SONIC_GAME_ID}`;
export const SONIC_INITIAL_AREA = "emerald-hill-zone";

export const SONIC_BOOTSTRAP_EVENTS = 5;
export const SONIC_SPEED_MEDIAN_MS = 45_000;
export const SONIC_COMPLETION_EMERALDS = 2;
export const SONIC_COMPLETION_CHECKPOINTS = 2;

export interface SonicWorldState {
  sessionId: string;
  profile: PlayerProfile;
  currentArea: string;
  currentLevel?: string;
  completedLevels: string[];
  checkpointsActivated: string[];
  rings: number;
  peakRings: number;
  emeraldsCollected: string[];
  bossesDefeated: string[];
  bossEngaged?: { boss: string; level: string };
}

export function emptySonicWorldState(
  sessionId: string,
  profile: PlayerProfile,
): SonicWorldState {
  return {
    sessionId,
    profile,
    currentArea: SONIC_INITIAL_AREA,
    completedLevels: [],
    checkpointsActivated: [],
    rings: 0,
    peakRings: 0,
    emeraldsCollected: [],
    bossesDefeated: [],
  };
}

function medianOf(values: number[]): number {
  if (values.length === 0) return Number.POSITIVE_INFINITY;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

export function observeSonicWorld(
  state: SonicWorldState,
  event: GameEvent,
): SonicWorldState {
  const next: SonicWorldState = { ...state };
  const data = event.data as Record<string, unknown>;

  if (event.type === GAME_TOPIC.areaEntered && typeof data.area === "string") {
    next.currentArea = data.area;
  }

  if (event.type === GAME_TOPIC.levelStarted && typeof data.level === "string") {
    next.currentLevel = data.level;
  }

  if (event.type === GAME_TOPIC.levelCompleted && typeof data.level === "string") {
    const level = data.level;
    next.completedLevels = state.completedLevels.includes(level)
      ? state.completedLevels
      : [...state.completedLevels, level];
  }

  if (
    event.type === GAME_TOPIC.checkpointActivated &&
    typeof data.checkpoint === "string"
  ) {
    const cp = data.checkpoint;
    next.checkpointsActivated = state.checkpointsActivated.includes(cp)
      ? state.checkpointsActivated
      : [...state.checkpointsActivated, cp];
    if (typeof data.rings === "number" && Number.isFinite(data.rings) && data.rings >= 0) {
      next.rings = data.rings;
      next.peakRings = Math.max(state.peakRings, data.rings);
    }
  }

  if (event.type === GAME_TOPIC.ringsCollected && typeof data.total === "number") {
    if (Number.isFinite(data.total) && data.total >= 0) {
      next.rings = data.total;
      next.peakRings = Math.max(state.peakRings, data.total);
    }
  }

  if (
    event.type === GAME_TOPIC.chaosEmeraldCollected &&
    typeof data.emerald === "string"
  ) {
    const emerald = data.emerald;
    next.emeraldsCollected = state.emeraldsCollected.includes(emerald)
      ? state.emeraldsCollected
      : [...state.emeraldsCollected, emerald];
  }

  if (
    event.type === GAME_TOPIC.bossEngaged &&
    typeof data.boss === "string" &&
    typeof data.level === "string"
  ) {
    next.bossEngaged = { boss: data.boss, level: data.level };
  }

  return next;
}

export interface SonicProfilerSignals {
  medianFast: boolean;
  emeralds: number;
  checkpoints: number;
  secretExits: number;
}

export function collectSonicSignals(
  events: readonly GameEvent[],
): SonicProfilerSignals {
  const durations: number[] = [];
  let secretExits = 0;
  const emeralds = new Set<string>();
  const checkpoints = new Set<string>();

  for (const event of events) {
    const data = event.data as Record<string, unknown>;
    if (event.type === GAME_TOPIC.levelCompleted) {
      if (typeof data.durationMs === "number") durations.push(data.durationMs);
      if (typeof data.exit === "string" && data.exit !== "normal") {
        secretExits += 1;
      }
    }
    if (
      event.type === GAME_TOPIC.chaosEmeraldCollected &&
      typeof data.emerald === "string"
    ) {
      emeralds.add(data.emerald);
    }
    if (
      event.type === GAME_TOPIC.checkpointActivated &&
      typeof data.checkpoint === "string"
    ) {
      checkpoints.add(data.checkpoint);
    }
  }

  return {
    medianFast: durations.length > 0 && medianOf(durations) < SONIC_SPEED_MEDIAN_MS,
    emeralds: emeralds.size,
    checkpoints: checkpoints.size,
    secretExits,
  };
}

/**
 * Infere o perfil de quem joga Sonic 2 de forma determinística.
 * Regra explícita: anéis isoladamente NUNCA determinam o perfil.
 */
export function inferSonicProfile(
  events: readonly GameEvent[],
): ProfileResult | undefined {
  if (events.length < SONIC_BOOTSTRAP_EVENTS) return undefined;
  const { medianFast, emeralds, checkpoints, secretExits } =
    collectSonicSignals(events);

  if (medianFast && emeralds === 0 && checkpoints <= 1) {
    return {
      profile: "speedrunner",
      confidence: 1,
      signals: ["mediana-rapida", "rota-direta", "sem-esmeraldas"],
    };
  }

  const plentyEmeralds = emeralds >= SONIC_COMPLETION_EMERALDS;
  const plentyCheckpoints = checkpoints >= SONIC_COMPLETION_CHECKPOINTS;
  const exploresOptional =
    plentyEmeralds ||
    (emeralds >= 1 && plentyCheckpoints) ||
    (plentyCheckpoints && secretExits >= 1);

  if (exploresOptional) {
    const confidence = plentyEmeralds && plentyCheckpoints ? 1 : 0.5;
    const signals: string[] = [];
    if (emeralds > 0) signals.push("esmeraldas-do-caos");
    if (plentyCheckpoints) signals.push("checkpoints-star-post");
    if (secretExits > 0) signals.push("rotas-opcionais");
    return {
      profile: "completionist",
      confidence,
      signals,
    };
  }

  return {
    profile: "casual",
    confidence: medianFast || emeralds > 0 ? 0.5 : 1,
    signals: ["progresso-regular", "sem-foco-em-tempo"],
  };
}

export function nextSonicGoalArea(
  index: KnowledgeIndex,
  state: SonicWorldState,
): { area: string; bossAct: KnowledgeLevel } | undefined {
  const ordered = [...index.areas].sort((a, b) => a.order - b.order);
  for (const area of ordered) {
    if (area.id === "special-stage") continue;
    const bossAct = index.levels.find(
      (level) => level.area === area.id && level.boss && level.kind === "main",
    );
    if (!bossAct) continue;
    if (state.completedLevels.includes(bossAct.id)) continue;
    if (state.bossesDefeated.includes(bossAct.id)) continue;
    return { area: area.id, bossAct };
  }
  return undefined;
}

export function sonicProgressionRecommendation(
  index: KnowledgeIndex,
  state: SonicWorldState,
): ProgressionRecommendation | undefined {
  // 1. Chefe engajado: sugere o monitor/transformação adequado ao perfil e contexto.
  if (state.bossEngaged !== undefined) {
    const boss = index.bosses.find((b) => b.id === state.bossEngaged?.boss);
    const bossName = boss?.name ?? state.bossEngaged.boss;
    const inDeathEgg = state.currentArea === "death-egg-zone";

    let preferredId = "shield";
    if (state.emeraldsCollected.length >= TOTAL_CHAOS_EMERALDS && !inDeathEgg) {
      preferredId = "super-sonic";
    } else if (state.profile === "speedrunner" && !inDeathEgg) {
      preferredId = "speed-shoes";
    }

    const powerUp = index.powerUps.find((p) => p.id === preferredId);
    if (powerUp !== undefined) {
      return {
        source: "progression-advisor",
        profile: state.profile,
        message: `Chefe ${bossName} em ${state.bossEngaged.level}: use ${powerUp.name} (${powerUp.effect}).`,
        evidence: { wikiPage: `${SONIC_WIKI_PREFIX}/power-ups/${powerUp.id}.md` },
      };
    }

    if (boss !== undefined) {
      return {
        source: "progression-advisor",
        profile: state.profile,
        message: `Chefe ${bossName} em ${state.bossEngaged.level}: concentre os ataques na janela segura entre golpes.`,
        evidence: { wikiPage: `${SONIC_WIKI_PREFIX}/bosses/${boss.id}.md` },
      };
    }
  }

  // 2. Oportunidade de Special Stage: 50+ anéis com Star Post ativado e esmeraldas faltando.
  const hasAllEmeralds = state.emeraldsCollected.length >= TOTAL_CHAOS_EMERALDS;
  if (
    state.profile !== "speedrunner" &&
    !hasAllEmeralds &&
    state.rings >= SPECIAL_STAGE_MIN_RINGS &&
    state.checkpointsActivated.length > 0
  ) {
    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `Você tem ${state.rings} anéis e Star Post ativo: entre no Special Stage para buscar uma Chaos Emerald (${state.emeraldsCollected.length}/${TOTAL_CHAOS_EMERALDS}).`,
      evidence: { wikiPage: `${SONIC_WIKI_PREFIX}/areas/special-stage.md` },
    };
  }

  // 3. Próximo objetivo por perfil.
  const goal = nextSonicGoalArea(index, state);
  if (goal === undefined) return undefined;

  if (state.profile === "speedrunner") {
    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `Rota direta: avance pelo caminho superior de ${goal.area} até ${goal.bossAct.name}, evitando desvios para Special Stage.`,
      evidence: { wikiPage: `${SONIC_WIKI_PREFIX}/levels/${goal.bossAct.id}.md` },
    };
  }

  if (state.profile === "completionist" && !hasAllEmeralds) {
    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `Faltam ${TOTAL_CHAOS_EMERALDS - state.emeraldsCollected.length} Chaos Emeralds (${state.emeraldsCollected.length}/${TOTAL_CHAOS_EMERALDS}): junte ${SPECIAL_STAGE_MIN_RINGS}+ anéis antes de um Star Post em ${goal.area}.`,
      evidence: { wikiPage: `${SONIC_WIKI_PREFIX}/areas/special-stage.md` },
    };
  }

  return {
    source: "progression-advisor",
    profile: state.profile,
    message: `Próximo objetivo: avance em ${goal.area} até o chefe em ${goal.bossAct.name}.`,
    evidence: { wikiPage: `${SONIC_WIKI_PREFIX}/areas/${goal.area}.md` },
  };
}
