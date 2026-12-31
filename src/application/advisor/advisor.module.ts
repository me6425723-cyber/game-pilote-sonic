import { type DynamicModule, Module } from "@nestjs/common";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { GAME_ADAPTER, GAME_CONTEXT } from "../../domain/game/game-context.js";
import { KNOWLEDGE_INDEX } from "../../domain/knowledge/knowledge-index.js";
import { resolveGameAdapter } from "../../game/game-registry.js";
import { loadKnowledge } from "../../infrastructure/knowledge/knowledge-loader.js";
import { ProgressionAdvisorService } from "./progression-advisor.service.js";

/**
 * O advisor de progressão: assina a telemetria e o perfil, consulta o
 * KnowledgeIndex da wiki selecionada e publica recomendações usando o
 * GameAdapter correspondente.
 */
@Module({
  imports: [EventBusModule],
  providers: [
    ProgressionAdvisorService,
    {
      provide: GAME_ADAPTER,
      useFactory: () => resolveGameAdapter(),
    },
    {
      provide: GAME_CONTEXT,
      useFactory: () => resolveGameAdapter().context,
    },
    {
      provide: KNOWLEDGE_INDEX,
      useFactory: () => loadKnowledge(resolveGameAdapter().context.wikiSlug),
    },
  ],
  exports: [ProgressionAdvisorService, KNOWLEDGE_INDEX, GAME_ADAPTER, GAME_CONTEXT],
})
export class AdvisorModule {
  static forGame(gameId?: string): DynamicModule {
    const adapter = resolveGameAdapter(gameId);
    return {
      module: AdvisorModule,
      imports: [EventBusModule],
      providers: [
        ProgressionAdvisorService,
        { provide: GAME_ADAPTER, useValue: adapter },
        { provide: GAME_CONTEXT, useValue: adapter.context },
        {
          provide: KNOWLEDGE_INDEX,
          useValue: loadKnowledge(adapter.context.wikiSlug),
        },
      ],
      exports: [ProgressionAdvisorService, KNOWLEDGE_INDEX, GAME_ADAPTER, GAME_CONTEXT],
    };
  }
}
