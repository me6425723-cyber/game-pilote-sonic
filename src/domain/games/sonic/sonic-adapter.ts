import {
  defineGameAdapter,
  type GameAdapter,
} from "../../game/game-context.js";
import { type GameEvent, type PlayerProfile } from "../../events/game-events.js";
import { type KnowledgeIndex } from "../../knowledge/knowledge-index.js";
import { type ProfileResult } from "../../profiler/infer-profile.js";
import { type ProgressionRecommendation } from "../../progression/progression-rules.js";
import {
  emptySonicWorldState,
  inferSonicProfile,
  observeSonicWorld,
  SONIC_GAME_ID,
  SONIC_INITIAL_AREA,
  sonicProgressionRecommendation,
  type SonicWorldState,
} from "./sonic-rules.js";

export function createSonicAdapter(): GameAdapter {
  return defineGameAdapter<SonicWorldState>({
    context: {
      id: SONIC_GAME_ID,
      displayName: "Sonic the Hedgehog 2",
      wikiSlug: SONIC_GAME_ID,
    },
    initialArea: SONIC_INITIAL_AREA,
    createInitialWorldState(sessionId: string, profile: PlayerProfile): SonicWorldState {
      return emptySonicWorldState(sessionId, profile);
    },
    withProfile(state: SonicWorldState, profile: PlayerProfile): SonicWorldState {
      return { ...state, profile };
    },
    observeWorld(state: SonicWorldState, event: GameEvent): SonicWorldState {
      return observeSonicWorld(state, event);
    },
    recommend(
      index: KnowledgeIndex,
      state: SonicWorldState,
    ): ProgressionRecommendation | undefined {
      return sonicProgressionRecommendation(index, state);
    },
    inferProfile(events: readonly GameEvent[]): ProfileResult | undefined {
      return inferSonicProfile(events);
    },
  });
}
