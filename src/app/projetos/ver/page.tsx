import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectDetailQueryClient } from "@/components/ProjectDetail/ProjectDetailClient";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import styles from "@/app/projetos/[slug]/ProjectDetail.module.css";

export const metadata: Metadata = {
  title: "Ficha de Iniciativa | Coletivo Inspira",
  description:
    "Visualização dinâmica de iniciativas aprovadas e publicadas no catálogo ao vivo do Coletivo Inspira.",
};

export default function ProjectDetailByQueryPage() {
  return (
    <Suspense
      fallback={
        <SiteShell>
          <article className={styles.page}>
            <div className="section-container">
              <header className={styles.heroInfo} role="status" aria-live="polite">
                <p className="eyebrow">Catálogo ao vivo</p>
                <h1 className={styles.title}>Carregando ficha da iniciativa...</h1>
                <p className={styles.summary}>
                  Preparando os dados públicos da iniciativa no Coletivo Inspira.
                </p>
              </header>
            </div>
          </article>
        </SiteShell>
      }
    >
      <ProjectDetailQueryClient />
    </Suspense>
  );
}
