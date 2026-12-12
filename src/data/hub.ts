import { HUDI_PAGES_URL } from "@/data/initiatives";
import { getInitiativeView, listInitiatives } from "@/domain/catalog";
import type { Project, ProjectPillar } from "@/types/project";

export interface Pillar {
  id: ProjectPillar;
  number: `0${1 | 2 | 3 | 4}`;
  title: string;
  summary: string;
  description: string;
  tone: "forest" | "orange" | "mint" | "mustard";
}

export interface ParticipationPath {
  label: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  accent: "orange" | "pink" | "mustard";
}

export const hubConfig = {
  name: "Coletivo Inspira",
  location: "Bonito-MS + Belo Horizonte-MG",
  hudiPagesUrl: HUDI_PAGES_URL,
  githubUrl: "https://github.com/coletivo-inspira",
  instagramUrl: "https://instagram.com/coletivo_inspira",
  whatsappUrl: "https://chat.whatsapp.com/LHMN8hm8a4ILdZGbatRv7G",
  solucoesPath: "/solucoes/",
  manifestoPath: "/manifesto/",
} as const;

export const pillars: readonly Pillar[] = [
  {
    id: "Tecnologia",
    number: "01",
    title: "Tecnologia e código",
    summary: "Subdomínios, GitHub Pages e LINO.",
    description:
      "Presença em seunome.inspira.dev.br, publicação no GitHub Pages e orquestração com o LINO.",
    tone: "forest",
  },
  {
    id: "Cultura",
    number: "02",
    title: "Cultura, arte e eventos",
    summary: "Carnabóia, Desapego, Guavira Photo e Meu Bloquinho.",
    description:
      "Festas, oficinas, imagens e redes criativas que ligam Bonito-MS a Belo Horizonte.",
    tone: "orange",
  },
  {
    id: "Saude",
    number: "03",
    title: "Saúde e acolhimento",
    summary: "Coletivo Cuida e Respira & Inspira.",
    description:
      "Acolhimento coletivo, práticas de respiração e encontros de escuta com cuidado ético.",
    tone: "mint",
  },
  {
    id: "Diversidade",
    number: "04",
    title: "Diversidade e empoderamento",
    summary: "Rede InspireELAS.",
    description:
      "Um espaço seguro para mulheres que fazem parte do ecossistema Inspira.",
    tone: "mustard",
  },
] as const;

export const participationPaths: readonly ParticipationPath[] = [
  {
    label: "Portfólio",
    title: "Dê um endereço ao seu trabalho.",
    description:
      "Crie e publique gratuitamente seu smartfólio para apresentar sua trajetória, seus serviços e seus projetos.",
    cta: "Criar meu portfólio gratuito",
    href: hubConfig.hudiPagesUrl,
    accent: "mustard",
  },
  {
    label: "Negócio local",
    title: "Transforme um desafio em solução.",
    description:
      "Aproxime seu comércio, pousada, hotel ou projeto do público com soluções digitais feitas para a sua realidade.",
    cta: "Conversar sobre meu negócio",
    href: hubConfig.instagramUrl,
    accent: "orange",
  },
  {
    label: "Comunidade",
    title: "Venha construir com a gente.",
    description:
      "Conheça projetos abertos, compartilhe ideias e conecte-se a quem faz parte do ecossistema Inspira.",
    cta: "Entrar na comunidade",
    href: hubConfig.whatsappUrl,
    accent: "pink",
  },
] as const;

const linoB2BInitiative = getInitiativeView("lino-b2b")?.initiative;
const culturaEventosInitiative = getInitiativeView(
  "producao-cultural-eventos",
)?.initiative;

export const solutionsOffers = [
  {
    id: "smartfolios",
    title: "Portfólios gratuitos",
    description:
      "Publique sua presença digital no ecossistema Inspira com o construtor HUDI Pages.",
    cta: "Criar portfólio",
    href: hubConfig.hudiPagesUrl,
  },
  {
    id: "lino-b2b",
    title: linoB2BInitiative?.title ?? "LINO e soluções B2B",
    description:
      linoB2BInitiative?.summary ??
      "Automação, presença e produtos digitais para negócios locais e equipes que precisam de velocidade.",
    cta: "Falar sobre tecnologia",
    href: hubConfig.instagramUrl,
  },
  {
    id: "cultura-eventos",
    title: "Cultura e eventos",
    description:
      culturaEventosInitiative?.summary ??
      "Produção, identidade e experiências que conectam território, memória e celebração.",
    cta: "Ver agenda cultural",
    href: "/#agenda",
  },
] as const;

const HOME_SHOWCASE_SLUGS = new Set([
  "canto-dos-passaros",
  "olhares",
  "hudi-pages",
  "carnaboia",
  "meu-bloquinho",
  "coletivo-cuida",
]);

/** Adapter da vitrine da home alimentado diretamente pelo catálogo central. */
export const projects: readonly Project[] = listInitiatives()
  .filter(
    (initiative) =>
      HOME_SHOWCASE_SLUGS.has(initiative.slug) && initiative.showcase !== undefined,
  )
  .map((initiative) => ({
    id: initiative.slug,
    slug: initiative.slug,
    title: initiative.title,
    eyebrow: initiative.eyebrow,
    pillar: initiative.pillar,
    showcase: initiative.showcase!,
    ...(initiative.stack ? { stack: initiative.stack } : {}),
    description: initiative.summary,
    location: initiative.territory,
    status: initiative.status,
    featured: initiative.featuredOnHome,
    href: initiative.externalHref ?? `/projetos/${initiative.slug}/`,
  }));
