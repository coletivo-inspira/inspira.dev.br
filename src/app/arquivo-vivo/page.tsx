import type { Metadata } from "next";
import { Suspense } from "react";
import { ArchiveGalleryClient } from "@/components/Archive/ArchiveGalleryClient";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { withBasePath } from "@/lib/basePath";
import styles from "../institutional.module.css";

export const metadata: Metadata = {
  title: "Arquivo Vivo | Coletivo Inspira",
  description:
    "Acervo visual, memórias relatadas, documentos históricos e registros do Coletivo Inspira entre Bonito-MS e Belo Horizonte-MG.",
};

export default function ArquivoVivoPage() {
  return (
    <SiteShell>
      <article className={styles.page}>
        <div className="section-container">
          <header style={{ marginBottom: "2.5rem" }}>
            <p className="eyebrow">Acervo e memória documental</p>
            <h1>Arquivo Vivo</h1>
            <p className={styles.lead}>
              Fotografias preservadas sem filtros modernos, documentos datados,
              pranchas editoriais e registros abertos. Cada entrada distingue o
              que já está comprovado, o que vem da memória relatada e o que
              segue em apuração.
            </p>
            <div className={styles.actions} style={{ marginTop: "1.5rem" }}>
              <a
                className="button buttonSecondary"
                href={withBasePath("/historia/")}
              >
                Ler linha histórica em 7 capítulos
              </a>
              <a
                className="button buttonSecondary"
                href={withBasePath("/projetos/")}
              >
                Ver catálogo completo de iniciativas
              </a>
            </div>
          </header>

          <Suspense
            fallback={
              <p role="status" aria-live="polite">
                Carregando registros do Arquivo Vivo...
              </p>
            }
          >
            <ArchiveGalleryClient />
          </Suspense>
        </div>
      </article>
    </SiteShell>
  );
}
