import type { Metadata } from "next";
import { PillarShowcase } from "@/components/PillarShowcase/PillarShowcase";

export const metadata: Metadata = {
  title: "Saúde, Acolhimento e Diversidade | Coletivo Inspira",
  description:
    "Coletivo Cuida, Respira & Inspira, Rede InspireELAS, Canto dos Pássaros e registros históricos preservados com rigor ético e documental.",
};

export default function SocialPage() {
  return (
    <PillarShowcase
      eyebrow="Pilares 03 e 04 · Saúde, acolhimento e diversidade"
      badgeLabel="Cuidado ético + espaço seguro"
      accentTone="mint"
      pillars={["Saude", "Diversidade"]}
      title="Cuidar é uma escolha coletiva."
      lead="Iniciativas de acolhimento, respiração, escuta territorial e protagonismo de mulheres apresentadas com transparência institucional, respeito à privacidade e rigor histórico."
      primaryAction={{
        label: "Ver encontros e cuidado no Arquivo Vivo",
        href: "/arquivo-vivo/?categoria=Encontro+e+cuidado",
      }}
      secondaryAction={{
        label: "Ler Capítulo 06 da História",
        href: "/historia/#capitulo-06",
      }}
      highlights={[
        {
          eyebrow: "Escopo institucional · Privacidade",
          title: "Coletivo Cuida sem exposição clínica nem promessas vazias",
          description:
            "O Coletivo Cuida organiza fluxos institucionais de apoio e acolhimento na Rede Inspira, sem coletar ou expor dados pessoais/clínicos no portal público.",
          note: "Sustentado em parte pela frente de soluções digitais do ecossistema, sem atribuir vínculos ou promessas operacionais não confirmadas.",
          href: "/projetos/coletivo-cuida/",
          ctaLabel: "Abrir ficha institucional do Coletivo Cuida",
          accent: "mint",
        },
        {
          eyebrow: "Separação histórica explícita",
          title: "Frentes atuais e memórias anteriores não são fundidas",
          description:
            "Por rigor documental, Respira & Inspira não assume continuidade histórica com Yoga em Bonito, assim como Rede InspireELAS permanece distinta de Mulheres Viajantes.",
          note: "Cada iniciativa tem ficha própria e contexto preservado sem conexões artificiais.",
          href: "/historia/#capitulo-03",
          ctaLabel: "Ver separação nos Capítulos 03 e 06",
          accent: "white",
        },
      ]}
      groups={[
        {
          id: "frentes-atuais-cuidado",
          eyebrow: "Em construção na Rede Inspira e em Bonito-MS",
          title: "Saúde integral, escuta e diversidade",
          description:
            "Projetos em desenvolvimento voltados a cuidado comunitário, respiração, vínculo territorial e fortalecimento de mulheres.",
          items: [
            {
              slug: "coletivo-cuida",
              customNote:
                "Apresentação estritamente institucional; sem dados clínicos, pessoais ou promessas sem lastro.",
            },
            {
              slug: "respira-e-inspira",
              customNote:
                "Frente atual de respiração e presença; sem vínculo histórico presumido com Yoga em Bonito.",
            },
            {
              slug: "rede-inspireelas",
              customNote:
                "Frente atual de diversidade e apoio mútuo; sem vínculo histórico presumido com Mulheres Viajantes.",
            },
            { slug: "canto-dos-passaros" },
          ],
        },
        {
          id: "memorias-anteriores",
          eyebrow: "Registros históricos separados",
          title: "Memórias relatadas em Bonito-MS",
          description:
            "Experiências anteriores relatadas pela comunidade e mantidas como registros independentes para confirmação de datas e participantes.",
          items: [
            {
              slug: "yoga-em-bonito",
              customNote:
                "Memória relatada em Bonito-MS, mantida separada de Respira & Inspira.",
            },
            {
              slug: "mulheres-viajantes",
              customNote:
                "Memória relatada em Bonito-MS, mantida separada de Rede InspireELAS.",
            },
          ],
        },
      ]}
      archiveBandTitle="Acompanhe os registros de cuidado e diversidade"
      archiveBandDescription="Explore as pranchas editoriais da categoria Encontro e cuidado no Arquivo Vivo ou navegue pelo catálogo completo."
      archiveLinks={[
        {
          label: "Encontro e cuidado no Arquivo Vivo",
          href: "/arquivo-vivo/?categoria=Encontro+e+cuidado",
        },
        { label: "Capítulo 06 · Novas correntezas", href: "/historia/#capitulo-06" },
        { label: "Catálogo completo (/projetos/)", href: "/projetos/" },
      ]}
    />
  );
}
