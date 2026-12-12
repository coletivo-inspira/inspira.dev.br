import type { Metadata } from "next";
import { MemberPortalClient } from "@/components/MemberPortal/MemberPortalClient";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import institutional from "../institutional.module.css";

export const metadata: Metadata = {
  title: "Portal de Membros | Coletivo Inspira",
  description:
    "Cadastre novas iniciativas, inscreva-se em projetos sociais, manifeste interesse em frentes e acompanhe o status dos seus pedidos com privacidade.",
};

export default function MembroPage() {
  return (
    <SiteShell>
      <article className={institutional.page}>
        <div className="section-container">
          <header>
            <p className="eyebrow">Participação · Rede Inspira</p>
            <h1>Portal de Membros</h1>
            <p className={institutional.lead}>
              Envie novas iniciativas para avaliação editorial, inscreva-se em
              projetos sociais ou manifeste interesse em frentes do coletivo
              acompanhando cada pedido em tempo real.
            </p>
          </header>

          <MemberPortalClient />
        </div>
      </article>
    </SiteShell>
  );
}
