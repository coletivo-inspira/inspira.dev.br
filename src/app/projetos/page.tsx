import type { Metadata } from "next";
import { ProjectsDirectoryClient } from "@/components/ProjectsDirectory/ProjectsDirectoryClient";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { withBasePath } from "@/lib/basePath";
import styles from "../institutional.module.css";

export const metadata: Metadata = {
  title: "Projetos e Iniciativas | Coletivo Inspira",
  description:
    "Catálogo completo das 23 iniciativas do Coletivo Inspira: projetos comunitários, produtos abertos, eventos, registros históricos e serviços comerciais.",
};

export default function ProjetosPage() {
  return (
    <SiteShell>
      <article className={styles.page}>
        <div className="section-container">
          <header style={{ marginBottom: "2.5rem" }}>
            <p className="eyebrow">Catálogo do ecossistema</p>
            <h1>Projetos, produtos e memória viva</h1>
            <p className={styles.lead}>
              Todas as 23 frentes documentadas do Coletivo Inspira — com
              separação explícita entre projetos comunitários, ferramentas
              gratuitas, eventos, registros históricos em apuração e serviços
              comerciais que sustentam a rede.
            </p>
            <div className={styles.actions} style={{ marginTop: "1.5rem" }}>
              <a
                className="button buttonSecondary"
                href={withBasePath("/arquivo-vivo/")}
              >
                Explorar Arquivo Vivo
              </a>
              <a
                className="button buttonSecondary"
                href={withBasePath("/solucoes/")}
              >
                Ver soluções comerciais e gratuitas
              </a>
            </div>
          </header>

          <ProjectsDirectoryClient />
        </div>
      </article>
    </SiteShell>
  );
}
