// Validação pura de payloads de telemetria (comum + Sonic 2) na fronteira de entrada.

import { GAME_TOPIC, type GameTopic } from "./game-events.js";
import { TOTAL_CHAOS_EMERALDS } from "./sonic-events.js";

export type PayloadValidationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

const VALID_EXITS = new Set(["normal", "secret", "keyhole"]);
const VALID_INVENTORY_REASONS = new Set(["check", "collect"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonNegativeFinite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/**
 * Valida o `data` de um tópico de telemetria `game/telemetry/*`.
 * Rejeita campos ausentes ou fora do contrato com mensagem clara em pt-BR.
 */
export function validateTelemetryPayload(
  topic: GameTopic,
  data: unknown,
): PayloadValidationResult {
  if (!isRecord(data)) {
    return { ok: false, error: `${topic}: data deve ser um objeto` };
  }

  switch (topic) {
    case GAME_TOPIC.areaEntered:
      if (!isNonEmptyString(data.area)) {
        return { ok: false, error: `${topic}: campo "area" obrigatório` };
      }
      return { ok: true };

    case GAME_TOPIC.levelStarted:
      if (!isNonEmptyString(data.level)) {
        return { ok: false, error: `${topic}: campo "level" obrigatório` };
      }
      return { ok: true };

    case GAME_TOPIC.levelCompleted:
      if (!isNonEmptyString(data.level)) {
        return { ok: false, error: `${topic}: campo "level" obrigatório` };
      }
      if (typeof data.exit !== "string" || !VALID_EXITS.has(data.exit)) {
        return {
          ok: false,
          error: `${topic}: campo "exit" inválido (esperado normal | secret | keyhole)`,
        };
      }
      if (!isNonNegativeFinite(data.durationMs)) {
        return {
          ok: false,
          error: `${topic}: campo "durationMs" deve ser número >= 0`,
        };
      }
      return { ok: true };

    case GAME_TOPIC.inventoryOpened:
      if (
        typeof data.reason !== "string" ||
        !VALID_INVENTORY_REASONS.has(data.reason)
      ) {
        return {
          ok: false,
          error: `${topic}: campo "reason" inválido (esperado check | collect)`,
        };
      }
      return { ok: true };

    case GAME_TOPIC.bossEngaged:
      if (!isNonEmptyString(data.boss)) {
        return { ok: false, error: `${topic}: campo "boss" obrigatório` };
      }
      if (!isNonEmptyString(data.level)) {
        return { ok: false, error: `${topic}: campo "level" obrigatório` };
      }
      return { ok: true };

    case GAME_TOPIC.checkpointActivated:
      if (!isNonEmptyString(data.level)) {
        return { ok: false, error: `${topic}: campo "level" obrigatório` };
      }
      if (!isNonEmptyString(data.checkpoint)) {
        return { ok: false, error: `${topic}: campo "checkpoint" obrigatório` };
      }
      if (data.rings !== undefined && !isNonNegativeFinite(data.rings)) {
        return {
          ok: false,
          error: `${topic}: campo "rings" deve ser número >= 0`,
        };
      }
      return { ok: true };

    case GAME_TOPIC.ringsCollected:
      if (!isNonEmptyString(data.level)) {
        return { ok: false, error: `${topic}: campo "level" obrigatório` };
      }
      if (!isNonNegativeFinite(data.delta)) {
        return {
          ok: false,
          error: `${topic}: campo "delta" deve ser número >= 0`,
        };
      }
      if (!isNonNegativeFinite(data.total)) {
        return {
          ok: false,
          error: `${topic}: campo "total" deve ser número >= 0`,
        };
      }
      return { ok: true };

    case GAME_TOPIC.chaosEmeraldCollected:
      if (!isNonEmptyString(data.emerald)) {
        return { ok: false, error: `${topic}: campo "emerald" obrigatório` };
      }
      if (!isNonEmptyString(data.source)) {
        return { ok: false, error: `${topic}: campo "source" obrigatório` };
      }
      if (
        typeof data.total !== "number" ||
        !Number.isInteger(data.total) ||
        data.total < 1 ||
        data.total > TOTAL_CHAOS_EMERALDS
      ) {
        return {
          ok: false,
          error: `${topic}: campo "total" deve ser inteiro entre 1 e ${TOTAL_CHAOS_EMERALDS}`,
        };
      }
      return { ok: true };

    default:
      return { ok: false, error: `${topic}: não é tópico de telemetria` };
  }
}

export function assertValidTelemetryPayload(
  topic: GameTopic,
  data: unknown,
): void {
  const result = validateTelemetryPayload(topic, data);
  if (!result.ok) {
    throw new Error(result.error);
  }
}
