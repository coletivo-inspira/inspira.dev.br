import type { Metadata } from "next";
import { AuthPanel } from "@/components/Auth/AuthPanel";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import institutional from "../institutional.module.css";

export const metadata: Metadata = {
  title: "Entrar no Portal | Coletivo Inspira",
  description:
    "Entre no Portal de Membros do Coletivo Inspira por link mágico no e-mail ou conta Google.",
};

export default function EntrarPage() {
  return (
    <SiteShell>
      <article className={institutional.page}>
        <div className="section-container">
          <header>
            <p className="eyebrow">Acesso · Portal de Membros</p>
            <h1>Entrar no Coletivo Inspira</h1>
            <p className={institutional.lead}>
              Autenticação por link mágico no e-mail ou login com Google para
              cadastrar iniciativas, inscrever-se em projetos sociais e acompanhar
              seus pedidos com privacidade.
            </p>
          </header>

          <AuthPanel />
        </div>
      </article>
    </SiteShell>
  );
}
