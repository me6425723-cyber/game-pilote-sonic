import { Inject, Injectable, Optional } from "@nestjs/common";
import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../../domain/events/game-events.js";
import {
  GAME_ADAPTER,
  type GameAdapter,
} from "../../domain/game/game-context.js";
import { EventBusService } from "../event-bus/event-bus.service.js";
import {
  emptyWorldState,
  nextGoalArea,
  observeWorld,
  progressionRecommendation,
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../../domain/progression/progression-rules.js";
import {
  KNOWLEDGE_INDEX,
  type KnowledgeIndex,
} from "../../domain/knowledge/knowledge-index.js";

const TELEMETRY_TOPICS = [
  GAME_TOPIC.areaEntered,
  GAME_TOPIC.levelStarted,
  GAME_TOPIC.levelCompleted,
  GAME_TOPIC.inventoryOpened,
  GAME_TOPIC.bossEngaged,
  GAME_TOPIC.checkpointActivated,
  GAME_TOPIC.ringsCollected,
  GAME_TOPIC.chaosEmeraldCollected,
] as const;

/**
 * Assina a telemetria e o perfil, consulta o `KnowledgeIndex` e delega o
 * cálculo de estado e recomendação ao `GameAdapter` injetado. Sem adaptador
 * explícito, mantém o comportamento padrão original (retrocompatibilidade).
 */
@Injectable()
export class ProgressionAdvisorService {
  private readonly states = new Map<string, unknown>();
  private readonly lastMessage = new Map<string, string>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
    @Inject(KNOWLEDGE_INDEX) private readonly index: KnowledgeIndex,
    @Optional() @Inject(GAME_ADAPTER) private readonly adapter?: GameAdapter,
  ) {
    for (const topic of TELEMETRY_TOPICS) {
      this.bus.subscribe(topic, (e) => this.onTelemetry(e));
    }
    this.bus.subscribe(GAME_TOPIC.profileChanged, (e) => this.onProfile(e));
  }

  private stateOf(sessionId: string): unknown {
    let state = this.states.get(sessionId);
    if (state === undefined) {
      state = this.adapter
        ? this.adapter.createInitialWorldState(sessionId, "casual")
        : emptyWorldState(sessionId, "casual");
      this.states.set(sessionId, state);
    }
    return state;
  }

  private onTelemetry(event: GameEvent): void {
    const state = this.stateOf(event.sessionId);
    const next = this.adapter
      ? this.adapter.observeWorld(state, event)
      : observeWorld(state as PlayerWorldState, {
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
    this.states.set(event.sessionId, next);

    const recommendation = this.adapter
      ? this.adapter.recommend(this.index, next)
      : progressionRecommendation(this.index, next as PlayerWorldState);
    this.publishIfNew(event.sessionId, recommendation, event.ts);
  }

  private onProfile(event: {
    sessionId: string;
    ts: number;
    data: { profile: PlayerProfile };
  }): void {
    const state = this.stateOf(event.sessionId);
    const updated = this.adapter
      ? this.adapter.withProfile(state, event.data.profile)
      : { ...(state as PlayerWorldState), profile: event.data.profile };
    this.states.set(event.sessionId, updated);

    const recommendation = this.adapter
      ? this.adapter.recommend(this.index, updated)
      : progressionRecommendation(this.index, updated as PlayerWorldState);
    this.publishIfNew(event.sessionId, recommendation, event.ts);
  }

  private publishIfNew(
    sessionId: string,
    recommendation: ProgressionRecommendation | undefined,
    ts: number,
  ): void {
    if (recommendation === undefined) return;
    const key = `${recommendation.profile}:${recommendation.message}`;
    if (this.lastMessage.get(sessionId) === key) return;
    this.lastMessage.set(sessionId, key);
    this.bus.publish({
      type: GAME_TOPIC.recommendations,
      sessionId,
      ts,
      data: {
        source: recommendation.source,
        profile: recommendation.profile,
        message: recommendation.message,
        evidence: recommendation.evidence,
      },
    });
  }
}

export { nextGoalArea };
