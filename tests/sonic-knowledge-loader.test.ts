import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  areasInOrder,
  bossById,
  levelById,
  powerUpById,
  type KnowledgeIndex,
} from "../src/domain/knowledge/knowledge-index.js";
import {
  KnowledgeLoaderError,
  loadKnowledge,
} from "../src/infrastructure/knowledge/knowledge-loader.js";

let fixtureRootDir: string | undefined;

function fixtureRoot(): string {
  fixtureRootDir = mkdtempSync(join(tmpdir(), "sonic-wiki-fixture-"));
  return fixtureRootDir;
}

function writePage(root: string, slug: string, dir: string, file: string, body: string): void {
  const dirPath = join(root, slug, dir);
  mkdirSync(dirPath, { recursive: true });
  writeFileSync(join(dirPath, file), body);
}

afterEach(() => {
  if (fixtureRootDir) rmSync(fixtureRootDir, { recursive: true, force: true });
  fixtureRootDir = undefined;
});

describe("loadKnowledge — integração com a wiki real de Sonic the Hedgehog 2", () => {
  const index: KnowledgeIndex = loadKnowledge(
    "sonic-the-hedgehog-2",
    "openwiki",
    { strictBossReferences: true },
  );

  it("carrega zonas, atos, power-ups, chefes e checkpoints de Sonic 2", () => {
    expect(index.game).toBe("sonic-the-hedgehog-2");
    expect(index.areas).toHaveLength(7);
    expect(index.levels).toHaveLength(11);
    expect(index.powerUps).toHaveLength(4);
    expect(index.bosses).toHaveLength(6);
    expect(index.checkpoints?.length).toBeGreaterThanOrEqual(1);
  });

  it("ordena as zonas da progressão principal corretamente", () => {
    const ordem = areasInOrder(index).map((a) => a.id);
    expect(ordem[0]).toBe("emerald-hill-zone");
    expect(ordem[1]).toBe("chemical-plant-zone");
    expect(ordem[5]).toBe("death-egg-zone");
    expect(ordem[6]).toBe("special-stage");
  });

  it("resolve referências de chefes e power-ups sem conteúdo de Mario", () => {
    expect(levelById(index, "emerald-hill-zone-2")?.boss).toBe(true);
    expect(bossById(index, "egg-drillster")?.castle).toBe("emerald-hill-zone-2");
    expect(powerUpById(index, "super-sonic")?.id).toBe("super-sonic");
    expect(index.areas.some((a) => a.id === "yoshis-island")).toBe(false);
  });

  it("mantém Super Mario World carregável por seleção explícita", () => {
    const mario = loadKnowledge("super-mario-world", "openwiki");
    expect(mario.game).toBe("super-mario-world");
    expect(mario.areas.some((a) => a.id === "yoshis-island")).toBe(true);
  });
});

describe("loadKnowledge — validação fail-fast para Sonic / multi-jogo", () => {
  it("rejeita level que referencia área inexistente", () => {
    const root = fixtureRoot();
    writePage(
      root,
      "sonic-fixture",
      "areas",
      "emerald-hill-zone.md",
      "```yaml\ntype: area\nid: emerald-hill-zone\nname: Emerald Hill Zone\norder: 1\nunlocks: []\n```\n",
    );
    writePage(
      root,
      "sonic-fixture",
      "levels",
      "broken-act.md",
      "```yaml\ntype: level\nid: broken-act\nname: Broken Act\narea: zona-fantasma\nkind: main\nexits: []\nprerequisites: []\nrewards: []\nboss: false\n```\n",
    );

    expect(() => loadKnowledge("sonic-fixture", root)).toThrowError(
      KnowledgeLoaderError,
    );
    expect(() => loadKnowledge("sonic-fixture", root)).toThrowError(
      /área inexistente "zona-fantasma"/,
    );
  });

  it("rejeita checkpoint com referência inválida e id duplicado", () => {
    const root = fixtureRoot();
    writePage(
      root,
      "sonic-fixture",
      "areas",
      "emerald-hill-zone.md",
      "```yaml\ntype: area\nid: emerald-hill-zone\nname: Emerald Hill Zone\norder: 1\nunlocks: []\n```\n",
    );
    writePage(
      root,
      "sonic-fixture",
      "levels",
      "emerald-hill-zone-1.md",
      "```yaml\ntype: level\nid: emerald-hill-zone-1\nname: Emerald Hill Act 1\narea: emerald-hill-zone\nkind: main\nexits: []\nprerequisites: []\nrewards: []\nboss: false\n```\n",
    );
    writePage(
      root,
      "sonic-fixture",
      "checkpoints",
      "star-post-a.md",
      "```yaml\ntype: checkpoint\nid: star-post-1\nname: Star Post 1\narea: emerald-hill-zone\nlevel: ato-inexistente\nrole: checkpoint\n```\n",
    );

    expect(() => loadKnowledge("sonic-fixture", root)).toThrowError(
      /level inexistente "ato-inexistente"/,
    );

    writePage(
      root,
      "sonic-fixture",
      "checkpoints",
      "star-post-a.md",
      "```yaml\ntype: checkpoint\nid: star-post-dup\nname: Star Post A\narea: emerald-hill-zone\nlevel: emerald-hill-zone-1\nrole: checkpoint\n```\n",
    );
    writePage(
      root,
      "sonic-fixture",
      "checkpoints",
      "star-post-b.md",
      "```yaml\ntype: checkpoint\nid: star-post-dup\nname: Star Post B\narea: emerald-hill-zone\nlevel: emerald-hill-zone-1\nrole: checkpoint\n```\n",
    );

    expect(() => loadKnowledge("sonic-fixture", root)).toThrowError(
      /id duplicado "star-post-dup"/,
    );
  });

  it("rejeita boss com ato inexistente no modo estrito", () => {
    const root = fixtureRoot();
    writePage(
      root,
      "sonic-fixture",
      "levels",
      "emerald-hill-zone-1.md",
      "```yaml\ntype: level\nid: emerald-hill-zone-1\nname: Emerald Hill Act 1\narea: emerald-hill-zone\nkind: main\nexits: []\nprerequisites: []\nrewards: []\nboss: false\n```\n",
    );
    writePage(
      root,
      "sonic-fixture",
      "bosses",
      "egg-drillster.md",
      "```yaml\ntype: boss\nid: egg-drillster\nname: Egg Drillster\ncastle: ato-faltando\ndefeated-unlocks: []\n```\n",
    );

    expect(() =>
      loadKnowledge("sonic-fixture", root, { strictBossReferences: true }),
    ).toThrowError(/ato\/castelo inexistente "ato-faltando"/);
  });
});
