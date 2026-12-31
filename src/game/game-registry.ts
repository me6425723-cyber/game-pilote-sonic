import { createGameRegistry, type GameAdapter, type GameContext } from "../domain/game/game-context.js";
import { createMarioAdapter, MARIO_GAME_ID } from "../domain/games/mario/mario-adapter.js";
import { createSonicAdapter } from "../domain/games/sonic/sonic-adapter.js";
import { SONIC_GAME_ID } from "../domain/games/sonic/sonic-rules.js";

export const DEFAULT_GAME_ID = MARIO_GAME_ID;

export const GAME_REGISTRY = createGameRegistry(
  [createMarioAdapter(), createSonicAdapter()],
  DEFAULT_GAME_ID,
  {
    mario: MARIO_GAME_ID,
    smw: MARIO_GAME_ID,
    sonic: SONIC_GAME_ID,
    "sonic-2": SONIC_GAME_ID,
    sonic2: SONIC_GAME_ID,
  },
);

export function resolveGameAdapter(rawGameId?: string): GameAdapter {
  return GAME_REGISTRY.resolve(rawGameId);
}

export function listSupportedGames(): readonly GameContext[] {
  return GAME_REGISTRY.list();
}
