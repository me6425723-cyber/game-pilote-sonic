import { describe, expect, it } from "vitest";
import {
  createGameRegistry,
  defineGameAdapter,
  UnknownGameError,
  type GameAdapter,
} from "../src/domain/game/game-context.js";

function stubAdapter(id: string, displayName: string): GameAdapter {
  return defineGameAdapter<{ count: number }>({
    context: { id, displayName, wikiSlug: id },
    initialArea: `${id}-start`,
    createInitialWorldState: () => ({ count: 0 }),
    withProfile: (state) => state,
    observeWorld: (state) => ({ count: state.count + 1 }),
    recommend: () => undefined,
    inferProfile: () => undefined,
  });
}

describe("createGameRegistry (contrato multi-jogo)", () => {
  const alpha = stubAdapter("alpha-game", "Alpha Game");
  const beta = stubAdapter("beta-game", "Beta Game");

  it("usa o jogo padrão quando nenhum identificador é informado", () => {
    const registry = createGameRegistry([alpha, beta], "alpha-game");
    expect(registry.resolve().context.id).toBe("alpha-game");
    expect(registry.resolve("").context.id).toBe("alpha-game");
    expect(registry.defaultGameId).toBe("alpha-game");
  });

  it("resolve jogo explícito e aliases em lowercase", () => {
    const registry = createGameRegistry([alpha, beta], "alpha-game", {
      beta: "beta-game",
    });
    expect(registry.resolve("beta-game").context.displayName).toBe("Beta Game");
    expect(registry.resolve("BETA").context.id).toBe("beta-game");
    expect(registry.has("beta")).toBe(true);
    expect(registry.has("gamma")).toBe(false);
  });

  it("lista os contextos registrados sem duplicar", () => {
    const registry = createGameRegistry([alpha, beta], "alpha-game");
    expect(registry.list().map((g) => g.id)).toEqual(["alpha-game", "beta-game"]);
  });

  it("falha rápido ao resolver jogo desconhecido", () => {
    const registry = createGameRegistry([alpha, beta], "alpha-game");
    expect(() => registry.resolve("jogo-inexistente")).toThrowError(
      UnknownGameError,
    );
    expect(() => registry.resolve("jogo-inexistente")).toThrowError(
      /alpha-game, beta-game/,
    );
  });

  it("rejeita registro duplicado ou default ausente", () => {
    expect(() => createGameRegistry([alpha, alpha], "alpha-game")).toThrowError(
      /duplicado/,
    );
    expect(() => createGameRegistry([alpha], "missing")).toThrowError(
      UnknownGameError,
    );
  });
});
