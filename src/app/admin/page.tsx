import type { Metadata } from "next";
import { AdminPanelClient } from "@/components/AdminPanel/AdminPanelClient";
import { SiteShell } from "@/components/SiteShell/SiteShell";

export const metadata: Metadata = {
  title: "Painel Administrativo | Coletivo Inspira",
  description:
    "Gestão editorial, curadoria do Arquivo Vivo, vínculos, aprovações de membros e papéis do Coletivo Inspira.",
};

export default function AdminPage() {
  return (
    <SiteShell>
      <AdminPanelClient />
    </SiteShell>
  );
}
