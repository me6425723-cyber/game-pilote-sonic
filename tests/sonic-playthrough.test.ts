import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAME_TOPIC } from "../src/domain/events/game-events.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { resolveGameAdapter } from "../src/game/game-registry.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { parseFita, runPlaythrough } from "../src/game/playthrough-runner.js";
import { attachConsole } from "../src/presentation/console/console-ui.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

async function runTape(gameId: string, path: string) {
  const adapter = resolveGameAdapter(gameId);
  const index = loadKnowledge(adapter.context.wikiSlug, "openwiki");
  const bus = new EventBusDouble();
  const profiles: string[] = [];
  const recs: Array<{ profile: string; message: string; wikiPage: string }> = [];
  const consoleLines: string[] = [];

  new PlayerProfilerService(bus, adapter);
  new ProgressionAdvisorService(bus, index, adapter);
  attachConsole(bus, (line) => consoleLines.push(line));

  bus.subscribe(GAME_TOPIC.profileChanged, (e) => profiles.push(e.data.profile));
  bus.subscribe(GAME_TOPIC.recommendations, (e) =>
    recs.push({
      profile: e.data.profile,
      message: e.data.message,
      wikiPage: e.data.evidence.wikiPage,
    }),
  );

  const fita = parseFita(readFileSync(path, "utf8"));
  await runPlaythrough(fita, bus, { speed: 0 });
  return { profiles, recs, consoleLines, wikiSlug: adapter.context.wikiSlug };
}

describe("fitas JSON — Sonic the Hedgehog 2", () => {
  const cases = [
    { file: "casual.json", expectedProfile: "casual" },
    { file: "completionist.json", expectedProfile: "completionist" },
    { file: "speedrunner.json", expectedProfile: "speedrunner" },
  ] as const;

  for (const { file, expectedProfile } of cases) {
    it(`executa ${file} inferindo perfil "${expectedProfile}" com evidência real`, async () => {
      const { profiles, recs, consoleLines, wikiSlug } = await runTape(
        "sonic-the-hedgehog-2",
        `src/game/fitas/sonic-the-hedgehog-2/${file}`,
      );

      expect(profiles.at(-1)).toBe(expectedProfile);
      expect(recs.length).toBeGreaterThan(0);
      expect(consoleLines.length).toBe(recs.length);
      for (const rec of recs) {
        expect(rec.wikiPage.startsWith(`openwiki/${wikiSlug}/`)).toBe(true);
        expect(existsSync(rec.wikiPage)).toBe(true);
      }
    });
  }
});

describe("fitas JSON — regressão Super Mario World", () => {
  const cases = [
    { file: "casual.json", expectedProfile: "casual" },
    { file: "completionist.json", expectedProfile: "completionist" },
    { file: "speedrunner.json", expectedProfile: "speedrunner" },
  ] as const;

  for (const { file, expectedProfile } of cases) {
    it(`executa ${file} de Mario preservando perfil "${expectedProfile}"`, async () => {
      const { profiles, recs, wikiSlug } = await runTape(
        "super-mario-world",
        `src/game/fitas/${file}`,
      );

      expect(profiles.at(-1)).toBe(expectedProfile);
      expect(recs.length).toBeGreaterThan(0);
      for (const rec of recs) {
        expect(rec.wikiPage.startsWith(`openwiki/${wikiSlug}/`)).toBe(true);
        expect(existsSync(rec.wikiPage)).toBe(true);
      }
    });
  }
});
