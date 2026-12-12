import type { ProjectFilter } from "@/types/project";

export interface NavLink {
  label: string;
  href: string;
}

export interface ProjectFilterLink extends NavLink {
  filter: ProjectFilter;
}

/** Header público: rotas dedicadas dos pilares e Manifesto. */
export const mainNavLinks: readonly NavLink[] = [
  { label: "Social", href: "/social/" },
  { label: "Tecnologia", href: "/tecnologia/" },
  { label: "Cultura", href: "/cultura/" },
  { label: "Manifesto", href: "/manifesto/" },
] as const;

/** Navegação secundária: memória, catálogo completo e soluções. */
export const secondaryNavLinks: readonly NavLink[] = [
  { label: "História", href: "/historia/" },
  { label: "Arquivo Vivo", href: "/arquivo-vivo/" },
  { label: "Projetos", href: "/projetos/" },
  { label: "Soluções", href: "/solucoes/" },
] as const;

export const projectFilterLinks: readonly ProjectFilterLink[] = [
  { label: "Todos", href: "/#vitrine", filter: "Todos" },
  { label: "Festas", href: "/#vitrine", filter: "Festas" },
  { label: "Arte", href: "/#vitrine", filter: "Arte" },
  { label: "Saúde", href: "/#vitrine", filter: "Saude" },
  { label: "Portfólios", href: "/#vitrine", filter: "Portfolios" },
] as const;
