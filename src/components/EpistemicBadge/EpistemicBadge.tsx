import type {
  EpistemicLevel,
  InitiativeKind,
  InitiativeStatus,
} from "@/domain/types";
import styles from "./EpistemicBadge.module.css";

export interface EpistemicBadgeProps {
  epistemic?: EpistemicLevel;
  status?: InitiativeStatus;
  kind?: InitiativeKind;
  historicalRecord?: boolean;
  compact?: boolean;
}

const EPISTEMIC_LABELS: Record<EpistemicLevel, string> = {
  "fato-comprovado": "Fato comprovado",
  "memoria-relatada": "Memória relatada",
  "hipotese-historica": "Hipótese histórica",
};

const KIND_LABELS: Record<InitiativeKind, string> = {
  projeto: "Projeto",
  produto: "Produto",
  evento: "Evento",
  "iniciativa-historica": "Iniciativa histórica",
  "servico-comercial": "Serviço comercial",
};

export function EpistemicBadge({
  epistemic,
  status,
  kind,
  historicalRecord = false,
  compact = false,
}: EpistemicBadgeProps) {
  if (!epistemic && !status && !kind && !historicalRecord) {
    return null;
  }

  return (
    <div
      className={`${styles.group} ${compact ? styles.compact : ""}`}
      aria-label="Metadados de registro"
    >
      {kind ? (
        <span className={`${styles.badge} ${styles.kind}`} data-kind={kind}>
          {KIND_LABELS[kind]}
        </span>
      ) : null}

      {status ? (
        <span
          className={`${styles.badge} ${styles.status}`}
          data-status={status}
        >
          {status}
        </span>
      ) : null}

      {epistemic ? (
        <span
          className={`${styles.badge} ${styles.epistemic}`}
          data-epistemic={epistemic}
        >
          <span className={styles.dot} aria-hidden="true" />
          {EPISTEMIC_LABELS[epistemic]}
        </span>
      ) : null}

      {historicalRecord ? (
        <span className={`${styles.badge} ${styles.historical}`}>
          Registro histórico
        </span>
      ) : null}
    </div>
  );
}
