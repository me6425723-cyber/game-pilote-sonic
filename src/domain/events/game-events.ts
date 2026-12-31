// Tipos canônicos de telemetria do jogo — a linguagem do glossário vivendo no código.
// Preserva todos os tópicos de Super Mario World e acrescenta os tópicos de Sonic 2
// sob o mesmo prefixo `game/telemetry/*`, compatível com `game/#` no broker MQTT.

import {
  type ChaosEmeraldCollectedData,
  type CheckpointActivatedData,
  type RingsCollectedData,
} from "./sonic-events.js";

export const GAME_TOPIC = {
  areaEntered: "game/telemetry/area_entered",
  levelStarted: "game/telemetry/level_started",
  levelCompleted: "game/telemetry/level_completed",
  inventoryOpened: "game/telemetry/inventory_opened",
  bossEngaged: "game/telemetry/boss_engaged",
  checkpointActivated: "game/telemetry/checkpoint_activated",
  ringsCollected: "game/telemetry/rings_collected",
  chaosEmeraldCollected: "game/telemetry/chaos_emerald_collected",
  profileChanged: "game/profile_changed",
  recommendations: "game/recommendations",
} as const;

export type GameTopic = (typeof GAME_TOPIC)[keyof typeof GAME_TOPIC];

export type AreaId =
  | "yoshis-island"
  | "donut-plains"
  | "forest-of-illusion"
  | "chocolate-island"
  | "valley-of-bowser"
  | "star-road";

export type ExitKind = "normal" | "secret" | "keyhole";

export type PlayerProfile = "casual" | "completionist" | "speedrunner";

export interface AreaEnteredData {
  area: AreaId | (string & {});
}

export interface LevelStartedData {
  level: string;
}

export interface LevelCompletedData {
  level: string;
  exit: ExitKind;
  durationMs: number;
}

export interface InventoryOpenedData {
  reason: "check" | "collect";
}

export interface BossEngagedData {
  boss: string;
  level: string;
}

export interface ProfileChangedData {
  profile: PlayerProfile;
  confidence: number;
  signals: string[];
}

export interface RecommendationData {
  source: "progression-advisor" | "world-advisor";
  profile: PlayerProfile;
  message: string;
  evidence: { wikiPage: string; events?: string[] };
}

export interface GameEventBase<T extends GameTopic> {
  sessionId: string;
  ts: number;
  game?: string;
}

export type EventPayload<T extends GameTopic> = T extends typeof GAME_TOPIC.areaEntered
  ? AreaEnteredData
  : T extends typeof GAME_TOPIC.levelStarted
    ? LevelStartedData
    : T extends typeof GAME_TOPIC.levelCompleted
      ? LevelCompletedData
      : T extends typeof GAME_TOPIC.inventoryOpened
        ? InventoryOpenedData
        : T extends typeof GAME_TOPIC.bossEngaged
          ? BossEngagedData
          : T extends typeof GAME_TOPIC.checkpointActivated
            ? CheckpointActivatedData
            : T extends typeof GAME_TOPIC.ringsCollected
              ? RingsCollectedData
              : T extends typeof GAME_TOPIC.chaosEmeraldCollected
                ? ChaosEmeraldCollectedData
                : T extends typeof GAME_TOPIC.profileChanged
                  ? ProfileChangedData
                  : T extends typeof GAME_TOPIC.recommendations
                    ? RecommendationData
                    : never;

export type GameEvent<T extends GameTopic = GameTopic> = T extends GameTopic
  ? {
      type: T;
      sessionId: string;
      ts: number;
      game?: string;
      data: EventPayload<T>;
    }
  : never;

export type {
  ChaosEmeraldCollectedData,
  CheckpointActivatedData,
  RingsCollectedData,
  SonicZoneId,
} from "./sonic-events.js";
