import type { Metadata } from "next";
import { PillarShowcase } from "@/components/PillarShowcase/PillarShowcase";

export const metadata: Metadata = {
  title: "Cultura, Arte e Eventos | Coletivo Inspira",
  description:
    "Carnabóia com oficinas e bastidores, Meu Bloquinho em BH, Festa Inspira, Guavira Photo, Olhares e memória cultural de Bonito-MS.",
};

export default function CulturaPage() {
  return (
    <PillarShowcase
      eyebrow="Pilar 02 · Cultura, arte e eventos"
      badgeLabel="Bonito-MS ↔ Belo Horizonte-MG"
      accentTone="orange"
      pillars={["Cultura"]}
      title="Existir também é celebrar e documentar."
      lead="Da pista independente no Sítio Água Santa às oficinas e bastidores do Carnabóia, passando pela fotografia territorial e pelo carnaval de rua em Belo Horizonte."
      primaryAction={{
        label: "Explorar acervo cultural no Arquivo Vivo",
        href: "/arquivo-vivo/?categoria=Festa+e+celebra%C3%A7%C3%A3o",
      }}
      secondaryAction={{
        label: "Ver linha do tempo histórica",
        href: "/historia/",
      }}
      highlights={[
        {
          eyebrow: "Destaque · Oficinas e bastidores",
          title: "Carnabóia nasce antes da festa: no mutirão de criação",
          description:
            "Em Bonito-MS, o Carnabóia se constrói com oficinas preparatórias, confecção de adereços e bastidores colaborativos registrados no Arquivo Vivo.",
          note: "Confira as fotografias locais preservadas sem filtros modernos e o caderno de oficinas.",
          href: "/arquivo-vivo/?categoria=Oficina+e+bastidores",
          ctaLabel: "Abrir oficinas e bastidores no Arquivo Vivo",
          accent: "lime",
        },
        {
          eyebrow: "Rigor documental",
          title: "Memória preservada sem inventar datas ou nomes",
          description:
            "Registros como as sessões de cinema em Bonito-MS permanecem sem nome oficial inventado, e o ingresso de 16/07 no Sítio Água Santa mantém seu ano em confirmação.",
          note: "A playlist 'INSPIRA - BONITO MS' de 05/07/2016 e a pasta 'Projeto INSPIRA 2020' (dez/2019) são marcos comprovados.",
          href: "/historia/#capitulo-02",
          ctaLabel: "Ler Capítulo 02 e Capítulo 03",
          accent: "mint",
        },
      ]}
      groups={[
        {
          id: "celebracoes-territorio",
          eyebrow: "Festas, rua e encontros",
          title: "Carnaval, música e encontros comunitários",
          description:
            "Iniciativas sazonais e marcos festivos que conectam criação coletiva, oficinas e ocupação cultural entre Bonito-MS e Belo Horizonte-MG.",
          items: [
            { slug: "carnaboia" },
            { slug: "meu-bloquinho" },
            { slug: "festa-inspira" },
            { slug: "desapego" },
            { slug: "passeios-e-experiencias-em-bonito" },
          ],
        },
        {
          id: "imagem-memoria",
          eyebrow: "Imagem, cinema e acervo",
          title: "Fotografia, narrativas visuais e registros históricos",
          description:
            "Projetos autorais de imagem em desenvolvimento e documentos históricos catalogados com transparência.",
          items: [
            { slug: "olhares" },
            { slug: "guavira-photo" },
            {
              slug: "cinema-e-sessoes-de-filmes",
              customNote:
                "Sem nome oficial de mostra ou cineclube confirmado no acervo; título mantido descritivo.",
            },
            { slug: "projeto-inspira-2020" },
            { slug: "tarore" },
            { slug: "producao-cultural-eventos" },
          ],
        },
      ]}
      archiveBandTitle="Memória cultural no Arquivo Vivo e na História"
      archiveBandDescription="Navegue pelas categorias de festa, oficinas e documentos ou acompanhe os sete capítulos da trajetória do coletivo."
      archiveLinks={[
        {
          label: "Festa e celebração",
          href: "/arquivo-vivo/?categoria=Festa+e+celebra%C3%A7%C3%A3o",
        },
        {
          label: "Oficina e bastidores",
          href: "/arquivo-vivo/?categoria=Oficina+e+bastidores",
        },
        {
          label: "Documento e memória",
          href: "/arquivo-vivo/?categoria=Documento+e+mem%C3%B3ria",
        },
        { label: "História em 7 capítulos", href: "/historia/" },
      ]}
    />
  );
}
