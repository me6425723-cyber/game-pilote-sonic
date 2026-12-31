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
  inferProfile,
  observe,
  type ProfileResult,
} from "../../domain/profiler/infer-profile.js";

interface ProfileSnapshot {
  profile: PlayerProfile;
  confidence: number;
  signals: string[];
}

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
 * Assina a telemetria, agrega os sinais da sessão e publica
 * `game/profile_changed` — na primeira inferência (após o bootstrap) e em
 * mudanças. Delega a regra de inferência ao `GameAdapter` injetado; sem
 * adaptador explícito, mantém a regra padrão original.
 */
@Injectable()
export class PlayerProfilerService {
  private readonly sessions = new Map<string, GameEvent[]>();
  private readonly inferred = new Map<string, ProfileSnapshot>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
    @Optional() @Inject(GAME_ADAPTER) private readonly adapter?: GameAdapter,
  ) {
    for (const topic of TELEMETRY_TOPICS) {
      this.bus.subscribe(topic, (e) => this.onTelemetry(e));
    }
  }

  private onTelemetry(event: GameEvent): void {
    const state = this.sessions.get(event.sessionId) ?? [];
    const next = observe(state, event);
    this.sessions.set(event.sessionId, next);

    const result: ProfileResult | undefined = this.adapter
      ? this.adapter.inferProfile(next)
      : inferProfile(next);
    if (!result) return;

    const previous = this.inferred.get(event.sessionId);
    if (previous?.profile === result.profile) return;

    const snapshot: ProfileSnapshot = {
      profile: result.profile,
      confidence: result.confidence,
      signals: result.signals,
    };
    this.inferred.set(event.sessionId, snapshot);
    this.bus.publish({
      type: GAME_TOPIC.profileChanged,
      sessionId: event.sessionId,
      ts: event.ts,
      data: snapshot,
    });
  }
}
