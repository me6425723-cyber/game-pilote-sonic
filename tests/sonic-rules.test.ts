import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  GAME_TOPIC,
  type GameEvent,
  type GameTopic,
} from "../src/domain/events/game-events.js";
import {
  emptySonicWorldState,
  inferSonicProfile,
  observeSonicWorld,
  sonicProgressionRecommendation,
} from "../src/domain/games/sonic/sonic-rules.js";
import { createSonicAdapter } from "../src/domain/games/sonic/sonic-adapter.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

function ev<T extends GameTopic>(
  topic: T,
  sessionId: string,
  ts: number,
  data: Record<string, unknown> = {},
): GameEvent<T> {
  return {
    type: topic,
    sessionId,
    ts,
    game: "sonic-the-hedgehog-2",
    data,
  } as unknown as GameEvent<T>;
}

describe("inferSonicProfile (regras determinísticas de Sonic 2)", () => {
  it("não infere antes do bootstrap de 5 eventos", () => {
    const events = [
      ev(GAME_TOPIC.areaEntered, "s1", 1, { area: "emerald-hill-zone" }),
      ev(GAME_TOPIC.levelStarted, "s1", 2, { level: "emerald-hill-zone-1" }),
      ev(GAME_TOPIC.ringsCollected, "s1", 3, {
        level: "emerald-hill-zone-1",
        delta: 10,
        total: 10,
      }),
      ev(GAME_TOPIC.checkpointActivated, "s1", 4, {
        level: "emerald-hill-zone-1",
        checkpoint: "star-post-1",
        rings: 10,
      }),
    ];
    expect(inferSonicProfile(events)).toBeUndefined();
  });

  it("não classifica perfil apenas pela quantidade de anéis (mesmo 150+)", () => {
    const events = [
      ev(GAME_TOPIC.areaEntered, "s1", 1, { area: "casino-night-zone" }),
      ev(GAME_TOPIC.levelStarted, "s1", 2, { level: "casino-night-zone-1" }),
      ev(GAME_TOPIC.ringsCollected, "s1", 3, {
        level: "casino-night-zone-1",
        delta: 50,
        total: 50,
      }),
      ev(GAME_TOPIC.ringsCollected, "s1", 4, {
        level: "casino-night-zone-1",
        delta: 50,
        total: 100,
      }),
      ev(GAME_TOPIC.ringsCollected, "s1", 5, {
        level: "casino-night-zone-1",
        delta: 50,
        total: 150,
      }),
    ];
    const result = inferSonicProfile(events);
    expect(result?.profile).toBe("casual");
    expect(result?.confidence).toBe(1);
  });

  it("classifica speedrunner com atos rápidos (<45s), zero esmeraldas e rota direta", () => {
    const events = [
      ev(GAME_TOPIC.areaEntered, "s1", 0, { area: "emerald-hill-zone" }),
      ev(GAME_TOPIC.levelStarted, "s1", 100, { level: "emerald-hill-zone-1" }),
      ev(GAME_TOPIC.levelCompleted, "s1", 30_100, {
        level: "emerald-hill-zone-1",
        exit: "normal",
        durationMs: 30_000,
      }),
      ev(GAME_TOPIC.levelStarted, "s1", 30_200, { level: "emerald-hill-zone-2" }),
      ev(GAME_TOPIC.levelCompleted, "s1", 65_200, {
        level: "emerald-hill-zone-2",
        exit: "normal",
        durationMs: 35_000,
      }),
    ];
    const result = inferSonicProfile(events);
    expect(result?.profile).toBe("speedrunner");
    expect(result?.confidence).toBe(1);
    expect(result?.signals).toContain("mediana-rapida");
  });

  it("classifica completionist com esmeraldas e checkpoints (confiança 1)", () => {
    const events = [
      ev(GAME_TOPIC.areaEntered, "s1", 0, { area: "emerald-hill-zone" }),
      ev(GAME_TOPIC.checkpointActivated, "s1", 100, {
        level: "emerald-hill-zone-1",
        checkpoint: "star-post-1",
        rings: 55,
      }),
      ev(GAME_TOPIC.chaosEmeraldCollected, "s1", 200, {
        emerald: "green-emerald",
        source: "special-stage-1",
        total: 1,
      }),
      ev(GAME_TOPIC.checkpointActivated, "s1", 300, {
        level: "chemical-plant-zone-1",
        checkpoint: "star-post-2",
        rings: 60,
      }),
      ev(GAME_TOPIC.chaosEmeraldCollected, "s1", 400, {
        emerald: "blue-emerald",
        source: "special-stage-2",
        total: 2,
      }),
    ];
    const result = inferSonicProfile(events);
    expect(result?.profile).toBe("completionist");
    expect(result?.confidence).toBe(1);
  });

  it("caso ambíguo: atos rápidos COM esmeraldas não viram speedrunner", () => {
    const events = [
      ev(GAME_TOPIC.levelStarted, "s1", 0, { level: "emerald-hill-zone-1" }),
      ev(GAME_TOPIC.levelCompleted, "s1", 28_000, {
        level: "emerald-hill-zone-1",
        exit: "normal",
        durationMs: 28_000,
      }),
      ev(GAME_TOPIC.chaosEmeraldCollected, "s1", 29_000, {
        emerald: "green-emerald",
        source: "special-stage-1",
        total: 1,
      }),
      ev(GAME_TOPIC.levelStarted, "s1", 30_000, { level: "emerald-hill-zone-2" }),
      ev(GAME_TOPIC.levelCompleted, "s1", 60_000, {
        level: "emerald-hill-zone-2",
        exit: "normal",
        durationMs: 30_000,
      }),
    ];
    const result = inferSonicProfile(events);
    expect(result?.profile).toBe("casual");
    expect(result?.confidence).toBe(0.5);
  });
});

describe("observeSonicWorld & sonicProgressionRecommendation", () => {
  const index = loadKnowledge("sonic-the-hedgehog-2", "openwiki", {
    strictBossReferences: true,
  });

  it("recomenda Special Stage ao completionist com 50+ anéis e Star Post ativo", () => {
    let state = emptySonicWorldState("s1", "completionist");
    state = observeSonicWorld(
      state,
      ev(GAME_TOPIC.ringsCollected, "s1", 10, {
        level: "emerald-hill-zone-1",
        delta: 54,
        total: 54,
      }),
    );
    state = observeSonicWorld(
      state,
      ev(GAME_TOPIC.checkpointActivated, "s1", 20, {
        level: "emerald-hill-zone-1",
        checkpoint: "star-post-1",
        rings: 54,
      }),
    );

    const rec = sonicProgressionRecommendation(index, state);
    expect(rec?.message).toContain("Special Stage");
    expect(rec?.evidence.wikiPage).toBe(
      "openwiki/sonic-the-hedgehog-2/areas/special-stage.md",
    );
    expect(existsSync(rec!.evidence.wikiPage)).toBe(true);
  });

  it("recomenda Shield ao casual e Speed Shoes ao speedrunner em boss", () => {
    const bossEvent = ev(GAME_TOPIC.bossEngaged, "s1", 10, {
      boss: "egg-drillster",
      level: "emerald-hill-zone-2",
    });

    const casualRec = sonicProgressionRecommendation(
      index,
      observeSonicWorld(emptySonicWorldState("s1", "casual"), bossEvent),
    );
    expect(casualRec?.message).toContain("Shield");
    expect(existsSync(casualRec!.evidence.wikiPage)).toBe(true);

    const speedRec = sonicProgressionRecommendation(
      index,
      observeSonicWorld(emptySonicWorldState("s1", "speedrunner"), bossEvent),
    );
    expect(speedRec?.message).toContain("Speed Shoes");
    expect(existsSync(speedRec!.evidence.wikiPage)).toBe(true);
  });

  it("não recomenda Super Sonic na Death Egg Zone (sem anéis no jogo original)", () => {
    let state = emptySonicWorldState("s1", "completionist");
    state.currentArea = "death-egg-zone";
    state.emeraldsCollected = [
      "emerald-1",
      "emerald-2",
      "emerald-3",
      "emerald-4",
      "emerald-5",
      "emerald-6",
      "emerald-7",
    ];
    state.bossEngaged = {
      boss: "death-egg-robot",
      level: "death-egg-zone-1",
    };

    const rec = sonicProgressionRecommendation(index, state);
    expect(rec?.message).not.toContain("Super Sonic");
    expect(rec?.message).toContain("Shield");
  });
});

describe("serviços compartilhados com SonicAdapter", () => {
  const index = loadKnowledge("sonic-the-hedgehog-2", "openwiki", {
    strictBossReferences: true,
  });
  let bus: EventBusDouble;
  let profiles: string[];
  let recs: Array<{ message: string; wikiPage: string }>;

  beforeEach(() => {
    bus = new EventBusDouble();
    profiles = [];
    recs = [];
    const adapter = createSonicAdapter();
    new PlayerProfilerService(bus, adapter);
    new ProgressionAdvisorService(bus, index, adapter);
    bus.subscribe(GAME_TOPIC.profileChanged, (e) => profiles.push(e.data.profile));
    bus.subscribe(GAME_TOPIC.recommendations, (e) =>
      recs.push({ message: e.data.message, wikiPage: e.data.evidence.wikiPage }),
    );
  });

  it("publica perfil e recomendações Sonic pela mesma seam do barramento", () => {
    bus.publish(ev(GAME_TOPIC.areaEntered, "s-sonic", 0, { area: "emerald-hill-zone" }));
    bus.publish(ev(GAME_TOPIC.levelStarted, "s-sonic", 100, { level: "emerald-hill-zone-1" }));
    bus.publish(
      ev(GAME_TOPIC.levelCompleted, "s-sonic", 25_100, {
        level: "emerald-hill-zone-1",
        exit: "normal",
        durationMs: 25_000,
      }),
    );
    bus.publish(ev(GAME_TOPIC.levelStarted, "s-sonic", 25_200, { level: "emerald-hill-zone-2" }));
    bus.publish(
      ev(GAME_TOPIC.levelCompleted, "s-sonic", 55_200, {
        level: "emerald-hill-zone-2",
        exit: "normal",
        durationMs: 30_000,
      }),
    );

    expect(profiles.at(-1)).toBe("speedrunner");
    expect(recs.length).toBeGreaterThan(0);
    expect(
      recs.every((r) => r.wikiPage.startsWith("openwiki/sonic-the-hedgehog-2/")),
    ).toBe(true);
    expect(recs.every((r) => existsSync(r.wikiPage))).toBe(true);
  });
});
