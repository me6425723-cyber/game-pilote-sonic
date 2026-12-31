import "reflect-metadata";
import { existsSync, readFileSync } from "node:fs";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { GAME_CONTEXT, type GameContext } from "../src/domain/game/game-context.js";
import { KNOWLEDGE_INDEX, type KnowledgeIndex } from "../src/domain/knowledge/knowledge-index.js";

describe("AppModule.forGame — regressão multi-jogo", () => {
  it("mantém Super Mario World como padrão", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const context = moduleRef.get<GameContext>(GAME_CONTEXT);
    const index = moduleRef.get<KnowledgeIndex>(KNOWLEDGE_INDEX);

    expect(context.id).toBe("super-mario-world");
    expect(index.game).toBe("super-mario-world");
    expect(index.areas.some((a) => a.id === "yoshis-island")).toBe(true);
    expect(index.areas.some((a) => a.id === "emerald-hill-zone")).toBe(false);
  });

  it("carrega Sonic the Hedgehog 2 pelo mesmo AppModule sem duplicar motor", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.forGame("sonic-the-hedgehog-2")],
    }).compile();

    const context = moduleRef.get<GameContext>(GAME_CONTEXT);
    const index = moduleRef.get<KnowledgeIndex>(KNOWLEDGE_INDEX);

    expect(context.id).toBe("sonic-the-hedgehog-2");
    expect(index.game).toBe("sonic-the-hedgehog-2");
    expect(index.areas.some((a) => a.id === "emerald-hill-zone")).toBe(true);
    expect(index.areas.some((a) => a.id === "yoshis-island")).toBe(false);
  });

  it("rejeita jogo desconhecido de forma explícita", () => {
    expect(() => AppModule.forGame("jogo-que-nao-existe")).toThrowError(
      /Jogo desconhecido/,
    );
  });
});

describe("fronteira arquitetural — zero vazamento de IDs de jogo no core", () => {
  const coreFiles = [
    "src/domain/game/game-context.ts",
    "src/application/profiler/player-profiler.service.ts",
    "src/application/advisor/progression-advisor.service.ts",
  ];

  for (const file of coreFiles) {
    it(`${file} não contém IDs fixos de Mario ou Sonic`, () => {
      const source = readFileSync(file, "utf8");
      expect(source).not.toContain("super-mario-world");
      expect(source).not.toContain("sonic-the-hedgehog-2");
      expect(source).not.toContain("yoshis-island");
      expect(source).not.toContain("emerald-hill-zone");
    });
  }
});

describe("integridade dos arquivos citados no README", () => {
  const citedPaths = [
    "docs/adr/0003-multi-game-strategy.md",
    "knowledge/sources/sonic-2-guide.md",
    "openwiki/sonic-the-hedgehog-2/index.md",
    "openwiki/sonic-the-hedgehog-2/world-map.md",
    "openwiki/sonic-the-hedgehog-2/areas/special-stage.md",
    "openwiki/sonic-the-hedgehog-2/checkpoints/star-post.md",
    "src/game/fitas/sonic-the-hedgehog-2/casual.json",
    "src/game/fitas/sonic-the-hedgehog-2/completionist.json",
    "src/game/fitas/sonic-the-hedgehog-2/speedrunner.json",
    "src/game/game-registry.ts",
    "src/domain/games/sonic/sonic-rules.ts",
    "src/domain/games/mario/mario-adapter.ts",
  ];

  for (const path of citedPaths) {
    it(`${path} existe e tem conteúdo`, () => {
      expect(existsSync(path)).toBe(true);
      expect(readFileSync(path, "utf8").trim().length).toBeGreaterThan(0);
    });
  }
});
