import { describe, expect, it } from "vitest";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import {
  assertValidTelemetryPayload,
  validateTelemetryPayload,
} from "../src/domain/events/validate-event.js";

describe("validateTelemetryPayload — eventos comuns (regressão Mario)", () => {
  it("aceita eventos válidos de Super Mario World", () => {
    expect(
      validateTelemetryPayload(GAME_TOPIC.areaEntered, { area: "yoshis-island" }),
    ).toEqual({ ok: true });
    expect(
      validateTelemetryPayload(GAME_TOPIC.levelCompleted, {
        level: "forest-of-illusion-4",
        exit: "secret",
        durationMs: 90_000,
      }),
    ).toEqual({ ok: true });
    expect(
      validateTelemetryPayload(GAME_TOPIC.inventoryOpened, { reason: "collect" }),
    ).toEqual({ ok: true });
    expect(
      validateTelemetryPayload(GAME_TOPIC.bossEngaged, {
        boss: "iggy",
        level: "iggys-castle",
      }),
    ).toEqual({ ok: true });
  });

  it("rejeita payload inválido de eventos comuns", () => {
    expect(
      validateTelemetryPayload(GAME_TOPIC.levelCompleted, {
        level: "yoshis-island-1",
        exit: "warp",
        durationMs: 1000,
      }).ok,
    ).toBe(false);
    expect(
      validateTelemetryPayload(GAME_TOPIC.levelCompleted, {
        level: "yoshis-island-1",
        exit: "normal",
        durationMs: -5,
      }).ok,
    ).toBe(false);
    expect(
      validateTelemetryPayload(GAME_TOPIC.areaEntered, { area: "" }).ok,
    ).toBe(false);
  });
});

describe("validateTelemetryPayload — eventos Sonic 2", () => {
  it("aceita eventos tipados de Sonic 2 válidos", () => {
    const checkpoint: GameEvent<typeof GAME_TOPIC.checkpointActivated> = {
      type: GAME_TOPIC.checkpointActivated,
      sessionId: "sonic-s1",
      ts: 1200,
      game: "sonic-the-hedgehog-2",
      data: { level: "emerald-hill-zone-1", checkpoint: "star-post-1", rings: 52 },
    };
    const rings: GameEvent<typeof GAME_TOPIC.ringsCollected> = {
      type: GAME_TOPIC.ringsCollected,
      sessionId: "sonic-s1",
      ts: 1500,
      game: "sonic-the-hedgehog-2",
      data: { level: "emerald-hill-zone-1", delta: 10, total: 62 },
    };
    const emerald: GameEvent<typeof GAME_TOPIC.chaosEmeraldCollected> = {
      type: GAME_TOPIC.chaosEmeraldCollected,
      sessionId: "sonic-s1",
      ts: 2200,
      game: "sonic-the-hedgehog-2",
      data: { emerald: "green-emerald", source: "special-stage-1", total: 1 },
    };

    expect(() => assertValidTelemetryPayload(checkpoint.type, checkpoint.data)).not.toThrow();
    expect(() => assertValidTelemetryPayload(rings.type, rings.data)).not.toThrow();
    expect(() => assertValidTelemetryPayload(emerald.type, emerald.data)).not.toThrow();
  });

  it("rejeita payloads inválidos de checkpoint, anéis e esmeralda", () => {
    expect(
      validateTelemetryPayload(GAME_TOPIC.checkpointActivated, {
        level: "emerald-hill-zone-1",
        checkpoint: "star-post-1",
        rings: -1,
      }).ok,
    ).toBe(false);
    expect(
      validateTelemetryPayload(GAME_TOPIC.ringsCollected, {
        level: "emerald-hill-zone-1",
        delta: 10,
        total: -10,
      }).ok,
    ).toBe(false);
    expect(
      validateTelemetryPayload(GAME_TOPIC.chaosEmeraldCollected, {
        emerald: "red-emerald",
        source: "special-stage-8",
        total: 8,
      }).ok,
    ).toBe(false);
    expect(
      validateTelemetryPayload(GAME_TOPIC.chaosEmeraldCollected, {
        emerald: "blue-emerald",
        source: "special-stage-1",
        total: 0,
      }).ok,
    ).toBe(false);
  });

  it("rejeita tópico não-telemetria", () => {
    expect(
      validateTelemetryPayload(GAME_TOPIC.profileChanged, {
        profile: "casual",
      }).ok,
    ).toBe(false);
  });
});
