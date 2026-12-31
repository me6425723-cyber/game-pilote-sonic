import { type DynamicModule, Module } from "@nestjs/common";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { GAME_ADAPTER, GAME_CONTEXT } from "../../domain/game/game-context.js";
import { resolveGameAdapter } from "../../game/game-registry.js";
import { PlayerProfilerService } from "./player-profiler.service.js";

@Module({
  imports: [EventBusModule],
  providers: [
    PlayerProfilerService,
    {
      provide: GAME_ADAPTER,
      useFactory: () => resolveGameAdapter(),
    },
    {
      provide: GAME_CONTEXT,
      useFactory: () => resolveGameAdapter().context,
    },
  ],
  exports: [PlayerProfilerService, GAME_ADAPTER, GAME_CONTEXT],
})
export class ProfilerModule {
  static forGame(gameId?: string): DynamicModule {
    const adapter = resolveGameAdapter(gameId);
    return {
      module: ProfilerModule,
      imports: [EventBusModule],
      providers: [
        PlayerProfilerService,
        { provide: GAME_ADAPTER, useValue: adapter },
        { provide: GAME_CONTEXT, useValue: adapter.context },
      ],
      exports: [PlayerProfilerService, GAME_ADAPTER, GAME_CONTEXT],
    };
  }
}
