import {
  defineGameAdapter,
  type GameAdapter,
} from "../../game/game-context.js";
import { type GameEvent, type PlayerProfile } from "../../events/game-events.js";
import { type KnowledgeIndex } from "../../knowledge/knowledge-index.js";
import { inferProfile, type ProfileResult } from "../../profiler/infer-profile.js";
import {
  emptyWorldState,
  observeWorld,
  progressionRecommendation,
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../../progression/progression-rules.js";

export const MARIO_GAME_ID = "super-mario-world";

export function createMarioAdapter(): GameAdapter {
  return defineGameAdapter<PlayerWorldState>({
    context: {
      id: MARIO_GAME_ID,
      displayName: "Super Mario World",
      wikiSlug: "super-mario-world",
    },
    initialArea: "yoshis-island",
    createInitialWorldState(sessionId: string, profile: PlayerProfile): PlayerWorldState {
      return emptyWorldState(sessionId, profile);
    },
    withProfile(state: PlayerWorldState, profile: PlayerProfile): PlayerWorldState {
      return { ...state, profile };
    },
    observeWorld(state: PlayerWorldState, event: GameEvent): PlayerWorldState {
      return observeWorld(state, {
        type: event.type,
        ts: event.ts,
        data: event.data as {
          area?: string;
          level?: string;
          exit?: string;
          boss?: string;
          reason?: string;
        },
      });
    },
    recommend(
      index: KnowledgeIndex,
      state: PlayerWorldState,
    ): ProgressionRecommendation | undefined {
      return progressionRecommendation(index, state);
    },
    inferProfile(events: readonly GameEvent[]): ProfileResult | undefined {
      return inferProfile(events);
    },
  });
}
