import type { Metadata } from "next";
import { SolucoesClient } from "@/components/Solucoes/SolucoesClient";

export const metadata: Metadata = {
  title: "Soluções | Coletivo Inspira",
  description:
    "Separação clara entre ferramenta comunitária gratuita (HUDI Pages) e serviços comerciais (LINO B2B, presença para negócios locais e produção cultural).",
};

export default function SolucoesPage() {
  return <SolucoesClient />;
}
