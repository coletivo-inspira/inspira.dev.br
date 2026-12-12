import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetailClient } from "@/components/ProjectDetail/ProjectDetailClient";
import { getInitiativeView, listInitiatives } from "@/domain/catalog";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ slug: string }> {
  return listInitiatives().map((initiative) => ({
    slug: initiative.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const view = getInitiativeView(slug);
  if (!view) {
    return {
      title: "Iniciativa não encontrada | Coletivo Inspira",
      description: "Catálogo de iniciativas do Coletivo Inspira.",
    };
  }
  return {
    title: `${view.initiative.title} | Coletivo Inspira`,
    description: view.initiative.summary,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const view = getInitiativeView(slug);

  if (!view) {
    notFound();
  }

  return <ProjectDetailClient slug={slug} />;
}
