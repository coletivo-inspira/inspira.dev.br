"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { impactMetrics as staticImpactMetrics, type ImpactMetric } from "@/data/impact";
import { deriveImpactMetrics } from "@/lib/catalogLive";
import { getImpactMetrics } from "@/lib/impact";
import styles from "./ImpactStrip.module.css";

export function ImpactStrip() {
  const { snapshot } = useLiveCatalog();
  const derivedMetrics = useMemo(() => deriveImpactMetrics(snapshot), [snapshot]);
  const [remoteMetrics, setRemoteMetrics] = useState<readonly ImpactMetric[] | null>(
    null,
  );

  useEffect(() => {
    const endpoint = process.env.NEXT_PUBLIC_IMPACT_URL?.trim();
    if (!endpoint) {
      setRemoteMetrics(null);
      return;
    }

    let cancelled = false;

    void getImpactMetrics().then((next) => {
      if (!cancelled) {
        setRemoteMetrics(next !== staticImpactMetrics ? next : null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = remoteMetrics ?? derivedMetrics;

  return (
    <section className={styles.strip} aria-labelledby="impact-title">
      <h2 id="impact-title" className="sr-only">
        O Coletivo Inspira em números
      </h2>
      <div className={styles.inner}>
        {metrics.map((metric) => (
          <div className={styles.metric} data-tone={metric.tone ?? "mint"} key={metric.label}>
            <div className={styles.top}>
              <strong>{metric.value}</strong>
            </div>
            <div className={styles.base}>
              <b>{metric.label}</b>
              <span>{metric.description}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
