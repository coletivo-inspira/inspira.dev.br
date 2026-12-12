"use client";

import { useEffect, useState } from "react";
import { hubConfig } from "@/data/hub";
import { withBasePath } from "@/lib/basePath";
import { getCurrentUserSession } from "@/lib/supabase/auth";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { InspiraLogo } from "@/components/Logo/InspiraLogo";
import styles from "./Footer.module.css";

const FOOTER_HUB_ROUTES = [
  { label: "Manifesto", href: "/manifesto/" },
  { label: "História", href: "/historia/" },
  { label: "Arquivo Vivo", href: "/arquivo-vivo/" },
  { label: "Projetos", href: "/projetos/" },
  { label: "Cultura", href: "/cultura/" },
  { label: "Tecnologia", href: "/tecnologia/" },
  { label: "Social", href: "/social/" },
  { label: "Soluções", href: "/solucoes/" },
] as const;

export function Footer() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsAdmin(false);
      return;
    }

    let active = true;
    const syncRole = async () => {
      try {
        const session = await getCurrentUserSession();
        if (active) {
          setIsAdmin(session.role === "admin");
        }
      } catch {
        if (active) {
          setIsAdmin(false);
        }
      }
    };

    void syncRole();

    const client = getSupabaseClient();
    const authSub = client?.auth?.onAuthStateChange?.(() => {
      void syncRole();
    });

    return () => {
      active = false;
      authSub?.data?.subscription?.unsubscribe?.();
    };
  }, []);

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div>
          <div className={styles.logoPanel}>
            <InspiraLogo variant="transparent" className={styles.footerLogo} />
          </div>
          <p className={styles.title}>Coletivo Inspira</p>
          <p>Cultura, tecnologia, cuidado e diversidade em movimento entre Bonito-MS e Belo Horizonte-MG.</p>
        </div>

        <div className={styles.navColumns}>
          <nav aria-label="Mapa do hub">
            <p className={styles.navHeading}>Navegar pelo hub</p>
            <div className={styles.routeGrid}>
              {FOOTER_HUB_ROUTES.map((route) => (
                <a key={route.href} href={withBasePath(route.href)}>
                  {route.label}
                </a>
              ))}
            </div>
          </nav>

          <nav aria-label="Links do rodapé">
            <p className={styles.navHeading}>Comunidade</p>
            <div className={styles.socialGrid}>
              <a href={hubConfig.instagramUrl}>Instagram</a>
              <a href={hubConfig.whatsappUrl}>WhatsApp</a>
              <a href={hubConfig.githubUrl}>GitHub</a>
            </div>
          </nav>

          <nav aria-label="Acesso e portal de membros">
            <p className={styles.navHeading}>Portal &amp; Acesso</p>
            <div className={styles.socialGrid}>
              <a href={withBasePath("/membro/")}>Portal de Membros</a>
              <a href={withBasePath("/entrar/")}>Entrar</a>
              {isAdmin ? <a href={withBasePath("/admin/")}>Admin</a> : null}
            </div>
          </nav>
        </div>
      </div>

      <div className={styles.sealRow}>
        <a
          className={styles.seal}
          href={withBasePath(hubConfig.solucoesPath)}
          aria-label="Selo Inspira — conhecer soluções em inspira.dev.br/solucoes"
        >
          <span className={styles.sealMark} aria-hidden="true">
            +I
          </span>
          <span className={styles.sealCopy}>
            <strong>Feito com +INSPIRA</strong>
            <span>inspira.dev.br/solucoes</span>
          </span>
        </a>
      </div>

      <div className={styles.bottom}>
        <span>© {new Date().getFullYear()} Coletivo Inspira</span>
        <span>Bonito-MS + Belo Horizonte-MG</span>
      </div>
    </footer>
  );
}
