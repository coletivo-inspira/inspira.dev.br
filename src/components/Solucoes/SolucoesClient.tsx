"use client";

import { useMemo } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import showcaseStyles from "@/components/PillarShowcase/PillarShowcase.module.css";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { hubConfig } from "@/data/hub";
import { resolveMedia } from "@/domain/mediaAdapter";
import { withBasePath } from "@/lib/basePath";
import {
  getInitiativeHref,
  getInitiativeViewFromSnapshot,
  queryInitiativesFromSnapshot,
} from "@/lib/catalogLive";
import styles from "@/app/institutional.module.css";

export function SolucoesClient() {
  const { snapshot } = useLiveCatalog();

  const hudiView = useMemo(
    () => getInitiativeViewFromSnapshot(snapshot, "hudi-pages"),
    [snapshot],
  );
  const hudiCover = hudiView?.cover ? resolveMedia(hudiView.cover.media) : null;

  const commercialServices = useMemo(
    () => queryInitiativesFromSnapshot(snapshot, { kind: "servico-comercial" }),
    [snapshot],
  );

  return (
    <SiteShell>
      <article className={styles.page}>
        <div className="section-container">
          <header className={showcaseStyles.hero}>
            <div className={showcaseStyles.heroTop}>
              <p className="eyebrow">Soluções do ecossistema</p>
              <span className={showcaseStyles.pillarTag} data-tone="mustard">
                Gratuito vs. Comercial
              </span>
            </div>

            <h1 className={showcaseStyles.title}>
              Ferramenta aberta para a comunidade. Serviços que sustentam a rede.
            </h1>

            <p className={showcaseStyles.lead}>
              O Coletivo Inspira separa de forma transparente o que é produto
              gratuito de código aberto e o que é serviço comercial contratável.
              Parte da receita dos serviços ajuda a viabilizar frentes sociais e
              culturais como o Coletivo Cuida e o Respira &amp; Inspira.
            </p>

            <div className={showcaseStyles.actions}>
              <a
                className="button buttonPrimary"
                href={hubConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Conversar pelo Instagram ↗
              </a>
              <a
                className="button buttonSecondary"
                href={hubConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Entrar na comunidade WhatsApp ↗
              </a>
            </div>
          </header>

          {hudiView ? (
            <section
              className={showcaseStyles.groupSection}
              aria-labelledby="solucao-gratuita-heading"
            >
              <div className={showcaseStyles.groupHeader}>
                <p className="eyebrow">1 · Ferramenta comunitária gratuita</p>
                <h2 id="solucao-gratuita-heading">
                  Produto aberto, gratuito e sem mensalidade
                </h2>
                <p>
                  Qualquer artista, terapeuta, estudante ou profissional pode
                  criar e publicar seu smartfólio no ecossistema Inspira sem
                  custo.
                </p>
              </div>

              <article className={showcaseStyles.freeFeatureCard}>
                <div className={showcaseStyles.freeFeatureBody}>
                  <span className={showcaseStyles.freeBadge}>
                    Produto comunitário · 100% gratuito
                  </span>
                  <EpistemicBadge
                    kind={hudiView.initiative.kind}
                    status={hudiView.initiative.status}
                    epistemic={hudiView.initiative.epistemic}
                    compact
                  />
                  <h3>{hudiView.initiative.title}</h3>
                  <p>{hudiView.initiative.summary}</p>
                  <div className={showcaseStyles.actions}>
                    {hudiView.initiative.externalHref ? (
                      <a
                        className="button buttonSecondary"
                        href={hudiView.initiative.externalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Criar meu portfólio gratuito ↗
                      </a>
                    ) : null}
                    <a
                      className="button buttonSecondary"
                      href={withBasePath(
                        getInitiativeHref(hudiView.initiative.slug),
                      )}
                    >
                      Ver ficha técnica →
                    </a>
                  </div>
                </div>

                {hudiCover ? (
                  <div className={showcaseStyles.freeFeaturePlate}>
                    <EditorialPlate
                      media={hudiCover}
                      alt={hudiView.initiative.title}
                      title={hudiView.initiative.title}
                      badgeText={hudiView.initiative.yearLabel}
                      variant="card"
                      sizes="(max-width: 719px) 100vw, 40vw"
                    />
                  </div>
                ) : null}
              </article>
            </section>
          ) : null}

          <section
            className={showcaseStyles.groupSection}
            aria-labelledby="servicos-comerciais-heading"
          >
            <div className={showcaseStyles.groupHeader}>
              <p className="eyebrow">
                2 · Serviços comerciais B2B e produção cultural
              </p>
              <h2 id="servicos-comerciais-heading">
                Contratação direta para negócios, equipes e eventos
              </h2>
              <p>
                Entregas sob medida com orçamento claro, infraestrutura leve e
                identidade territorial — distintas dos produtos comunitários
                gratuitos.
              </p>
            </div>

            <div className={showcaseStyles.cardGrid}>
              {commercialServices.map((service) => {
                const view = getInitiativeViewFromSnapshot(snapshot, service.slug);
                const coverMedia = view?.cover
                  ? resolveMedia(view.cover.media)
                  : null;
                const serviceHref = withBasePath(getInitiativeHref(service.slug));

                return (
                  <article key={service.slug} className={showcaseStyles.card}>
                    {coverMedia ? (
                      <div className={showcaseStyles.cardPlate}>
                        <EditorialPlate
                          media={coverMedia}
                          alt={service.title}
                          title={service.title}
                          badgeText={service.yearLabel}
                          variant="card"
                          sizes="(max-width: 719px) 100vw, (max-width: 1079px) 50vw, 33vw"
                        />
                      </div>
                    ) : null}

                    <div className={showcaseStyles.cardBody}>
                      <span className={showcaseStyles.commercialBadge}>
                        Serviço comercial contratável
                      </span>
                      <div className={showcaseStyles.cardMetaRow}>
                        <span>{service.eyebrow}</span>
                        <span>{service.territory}</span>
                      </div>

                      <EpistemicBadge
                        kind={service.kind}
                        status={service.status}
                        epistemic={service.epistemic}
                        compact
                      />

                      <h3 className={showcaseStyles.cardTitle}>
                        <a href={serviceHref}>{service.title}</a>
                      </h3>

                      <p className={showcaseStyles.cardSummary}>
                        {service.summary}
                      </p>
                    </div>

                    <div className={showcaseStyles.cardFooter}>
                      <a className={showcaseStyles.cardLink} href={serviceHref}>
                        Ver detalhes do serviço →
                      </a>
                      <a
                        className={showcaseStyles.externalLink}
                        href={hubConfig.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Solicitar conversa ↗
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <aside
            className={showcaseStyles.archiveBand}
            aria-label="Canais diretos de contato"
          >
            <div>
              <h2>Quer tirar uma ideia do papel ou contratar uma entrega?</h2>
              <p>
                Fale diretamente com a equipe pelo Instagram ou participe da
                comunidade no WhatsApp para alinhar escopo, prazos e parcerias
                entre Bonito-MS, Belo Horizonte-MG e projetos digitais.
              </p>
            </div>
            <div className={showcaseStyles.archiveLinks}>
              <a
                className={showcaseStyles.archiveLinkBtn}
                href={hubConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram @coletivo_inspira ↗
              </a>
              <a
                className={showcaseStyles.archiveLinkBtn}
                href={hubConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Comunidade no WhatsApp ↗
              </a>
              <a
                className={showcaseStyles.archiveLinkBtn}
                href={withBasePath("/projetos/")}
              >
                Ver todas as {snapshot.initiatives.length} iniciativas →
              </a>
            </div>
          </aside>
        </div>
      </article>
    </SiteShell>
  );
}
