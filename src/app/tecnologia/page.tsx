import type { Metadata } from "next";
import { PillarShowcase } from "@/components/PillarShowcase/PillarShowcase";
import { SectionCommunity } from "@/components/SectionCommunity/SectionCommunity";

export const metadata: Metadata = {
  title: "Tecnologia e Código Aberto | Coletivo Inspira",
  description:
    "HUDI Pages gratuito, LINO, Vitrine Inspira, Desafio Liga Jovem (agosto de 2024) e repositórios públicos do Coletivo Inspira no GitHub.",
};

export default function TecnologiaPage() {
  return (
    <PillarShowcase
      eyebrow="Pilar 01 · Tecnologia e código"
      badgeLabel="Código aberto + autonomia digital"
      accentTone="lime"
      pillars={["Tecnologia"]}
      title="Precisão do código a serviço da rede."
      lead="Ferramentas gratuitas para dar endereço próprio a artistas, terapeutas e projetos comunitários, automação aberta com o LINO e código público no GitHub."
      primaryAction={{
        label: "Conhecer ferramentas e soluções",
        href: "/solucoes/",
      }}
      secondaryAction={{
        label: "Ver tecnologia no Arquivo Vivo",
        href: "/arquivo-vivo/?categoria=Tecnologia+e+c%C3%B3digo",
      }}
      highlights={[
        {
          eyebrow: "Produto gratuito da comunidade",
          title: "HUDI Pages: smartfólios abertos sem custo",
          description:
            "Construtor modular no GitHub Pages para qualquer pessoa publicar seu portfólio com autonomia, sem depender de plataformas fechadas.",
          note: "Produto aberto e gratuito — distinto dos serviços comerciais contratáveis em /solucoes/.",
          href: "/projetos/hudi-pages/",
          ctaLabel: "Ver ficha do HUDI Pages",
          accent: "lime",
        },
        {
          eyebrow: "Marco de agosto de 2024",
          title: "Participação no Desafio Liga Jovem",
          description:
            "Em agosto de 2024, o envolvimento no Desafio Liga Jovem ajudou a testar ideias de prototipação e impacto social que fortaleceram a frente digital.",
          note: "Registro documentado exclusivamente pela participação em agosto de 2024, sem reivindicação de colocação ou premiação.",
          href: "/projetos/desafio-liga-jovem/",
          ctaLabel: "Ler registro completo",
          accent: "mint",
        },
      ]}
      groups={[
        {
          id: "produtos-abertos",
          eyebrow: "Produtos e prototipação",
          title: "Sistemas abertos, hub público e participação formativa",
          description:
            "Arquitetura em TypeScript e Next.js mantida pelo coletivo para democratizar presença online e fluxos digitais.",
          items: [
            { slug: "hudi-pages" },
            { slug: "lino" },
            { slug: "vitrine-inspira" },
            {
              slug: "desafio-liga-jovem",
              customNote:
                "Participação comprovada em agosto de 2024, sem atribuição de prêmio ou colocação final.",
            },
          ],
        },
        {
          id: "sustentacao-tecnica",
          eyebrow: "Serviços comerciais ligados à frente técnica",
          title: "Soluções contratáveis que financiam o ecossistema",
          description:
            "Além dos produtos gratuitos, o coletivo oferece automação B2B e páginas para negócios locais como modelo de sustentação.",
          items: [
            { slug: "lino-b2b" },
            { slug: "presenca-negocios-locais" },
          ],
        },
      ]}
      archiveBandTitle="Registros de tecnologia e história da frente digital"
      archiveBandDescription="Veja como a tecnologia e código aberto entraram na trajetória do coletivo no Capítulo 04 e no Capítulo 05."
      archiveLinks={[
        {
          label: "Tecnologia e código no Arquivo Vivo",
          href: "/arquivo-vivo/?categoria=Tecnologia+e+c%C3%B3digo",
        },
        { label: "Capítulo 05 · Experimentar é construir", href: "/historia/#capitulo-05" },
        { label: "Soluções gratuitas e B2B", href: "/solucoes/" },
      ]}
    >
      <SectionCommunity />
    </PillarShowcase>
  );
}
