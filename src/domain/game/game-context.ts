// Contrato multi-jogo do core: define a seam de seleção de jogo e a interface
// de adaptador/estratégia sem importar IDs, fases ou regras de nenhum título.

import { type GameEvent, type PlayerProfile } from "../events/game-events.js";
import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";
import { type ProfileResult } from "../profiler/infer-profile.js";
import { type ProgressionRecommendation } from "../progression/progression-rules.js";

/** Identificador em kebab-case de um jogo registrado (também usado em openwiki/<slug>/). */
export type GameId = string;

/** Contexto descritivo do jogo ativo na sessão. */
export interface GameContext {
  readonly id: GameId;
  readonly displayName: string;
  readonly wikiSlug: string;
}

/** Token de DI do contexto do jogo selecionado. */
export const GAME_CONTEXT = Symbol("GameContext");

/** Token de DI da estratégia/adaptador de regras do jogo selecionado. */
export const GAME_ADAPTER = Symbol("GameAdapter");

/**
 * Interface tipada para implementação de regras específicas de cada jogo.
 */
export interface TypedGameAdapter<TState> {
  readonly context: GameContext;
  readonly initialArea: string;
  createInitialWorldState(sessionId: string, profile: PlayerProfile): TState;
  withProfile(state: TState, profile: PlayerProfile): TState;
  observeWorld(state: TState, event: GameEvent): TState;
  recommend(
    index: KnowledgeIndex,
    state: TState,
  ): ProgressionRecommendation | undefined;
  inferProfile(events: readonly GameEvent[]): ProfileResult | undefined;
}

/**
 * Estratégia por jogo (tipo apagado na fronteira) injetada nos serviços
 * compartilhados (`PlayerProfilerService` e `ProgressionAdvisorService`).
 * Compatível com `strictFunctionTypes: true` sem uso de `any`.
 */
export interface GameAdapter {
  readonly context: GameContext;
  readonly initialArea: string;
  createInitialWorldState(sessionId: string, profile: PlayerProfile): unknown;
  withProfile(state: unknown, profile: PlayerProfile): unknown;
  observeWorld(state: unknown, event: GameEvent): unknown;
  recommend(
    index: KnowledgeIndex,
    state: unknown,
  ): ProgressionRecommendation | undefined;
  inferProfile(events: readonly GameEvent[]): ProfileResult | undefined;
}

/**
 * Adapta um `TypedGameAdapter<TState>` ao contrato `GameAdapter` mantendo
 * tipagem estrita dentro do módulo de cada jogo.
 */
export function defineGameAdapter<TState>(
  adapter: TypedGameAdapter<TState>,
): GameAdapter {
  return {
    context: adapter.context,
    initialArea: adapter.initialArea,
    createInitialWorldState: (sessionId, profile) =>
      adapter.createInitialWorldState(sessionId, profile),
    withProfile: (state, profile) =>
      adapter.withProfile(state as TState, profile),
    observeWorld: (state, event) =>
      adapter.observeWorld(state as TState, event),
    recommend: (index, state) => adapter.recommend(index, state as TState),
    inferProfile: (events) => adapter.inferProfile(events),
  };
}

/**
 * Registro explícito de adaptadores suportados. Mantém a seleção determinística
 * e falha rápido quando um identificador desconhecido é solicitado.
 */
export interface GameRegistry {
  readonly defaultGameId: GameId;
  list(): readonly GameContext[];
  has(gameId: string): boolean;
  resolve(rawGameId?: string): GameAdapter;
}

export class UnknownGameError extends Error {
  constructor(requested: string, supported: readonly string[]) {
    super(
      `Jogo desconhecido "${requested}". Jogos suportados: ${supported.join(", ")}.`,
    );
    this.name = "UnknownGameError";
  }
}

/**
 * Cria um registro imutável de jogos com validação fail-fast.
 */
export function createGameRegistry(
  adapters: readonly GameAdapter[],
  defaultGameId: GameId,
  aliases: Readonly<Record<string, GameId>> = {},
): GameRegistry {
  const byId = new Map<GameId, GameAdapter>();
  for (const adapter of adapters) {
    if (byId.has(adapter.context.id)) {
      throw new Error(`Jogo duplicado no registro: "${adapter.context.id}".`);
    }
    byId.set(adapter.context.id, adapter);
  }
  if (!byId.has(defaultGameId)) {
    throw new UnknownGameError(defaultGameId, [...byId.keys()]);
  }

  const normalize = (raw: string): string => {
    const trimmed = raw.trim().toLowerCase();
    return aliases[trimmed] ?? trimmed;
  };

  return {
    defaultGameId,
    list(): readonly GameContext[] {
      return [...byId.values()].map((a) => a.context);
    },
    has(gameId: string): boolean {
      return byId.has(normalize(gameId));
    },
    resolve(rawGameId?: string): GameAdapter {
      if (rawGameId === undefined || rawGameId.trim() === "") {
        return byId.get(defaultGameId)!;
      }
      const id = normalize(rawGameId);
      const adapter = byId.get(id);
      if (!adapter) {
        throw new UnknownGameError(rawGameId, [...byId.keys()]);
      }
      return adapter;
    },
  };
}
