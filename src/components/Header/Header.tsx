"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { mainNavLinks, secondaryNavLinks } from "@/data/navigation";
import { withBasePath } from "@/lib/basePath";
import { getCurrentUserSession } from "@/lib/supabase/auth";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import styles from "./Header.module.css";

function normalizeRoute(path: string): string {
  if (!path) return "/";
  const base = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");
  const stripped = base && path.startsWith(base) ? path.slice(base.length) || "/" : path;
  const clean = stripped.replace(/\/+$/, "");
  return clean || "/";
}

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const pathname = normalizeRoute(usePathname() ?? "");
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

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
  }, [pathname]);

  const isActive = (href: string) => {
    const target = normalizeRoute(href);
    if (target === "/") return pathname === "/";
    return pathname === target || pathname.startsWith(`${target}/`);
  };

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a
          href={withBasePath("/#inicio")}
          className={styles.brand}
          aria-label="+INSPIRA"
          onClick={closeMobileMenu}
        >
          <span className={styles.plus} aria-hidden="true">
            <svg viewBox="0 0 196 196">
              <rect width="196" height="196" fill="#BAFF29" />
              <path
                d="M75 19 H121 V75 H177 V121 H121 V177 H75 V121 H19 V75 H75 V19 Z"
                fill="#133824"
              />
            </svg>
          </span>
          <span aria-hidden="true">INSPIRA</span>
        </a>

        <nav className={styles.desktopNav} aria-label="Navegação principal">
          {mainNavLinks.map((item) => (
            <a
              key={`${item.label}-${item.href}`}
              href={withBasePath(item.href)}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          className={styles.menuButton}
          aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="menu-mobile"
          onClick={() => setIsMobileMenuOpen((current) => !current)}
        >
          <span />
          <span />
        </button>
      </div>

      <div className={styles.secondaryBar}>
        <nav
          className={styles.secondaryInner}
          aria-label="Navegação de memória, catálogo e conta"
        >
          <span className={styles.secondaryLabel}>Explorar rede</span>
          <div className={styles.secondaryGroup}>
            <div className={styles.secondaryLinks}>
              {secondaryNavLinks.map((item) => (
                <a
                  key={`sec-${item.label}-${item.href}`}
                  href={withBasePath(item.href)}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className={styles.accountLinks}>
              <a
                href={withBasePath("/membro/")}
                className={styles.memberLink}
                aria-current={isActive("/membro/") ? "page" : undefined}
              >
                Portal de Membros
              </a>
              <a
                href={withBasePath("/entrar/")}
                className={styles.loginLink}
                aria-current={isActive("/entrar/") ? "page" : undefined}
              >
                Entrar
              </a>
              {isAdmin ? (
                <a
                  href={withBasePath("/admin/")}
                  className={styles.adminLink}
                  aria-current={isActive("/admin/") ? "page" : undefined}
                >
                  Admin
                </a>
              ) : null}
            </div>
          </div>
        </nav>
      </div>

      <nav
        id="menu-mobile"
        className={`${styles.mobileNav} ${isMobileMenuOpen ? styles.mobileNavOpen : ""}`}
        aria-label="Navegação mobile"
      >
        <p className={styles.mobileGroupTitle}>Frentes & Manifesto</p>
        {mainNavLinks.map((item) => (
          <a
            key={`mobile-${item.label}-${item.href}`}
            href={withBasePath(item.href)}
            aria-current={isActive(item.href) ? "page" : undefined}
            onClick={closeMobileMenu}
          >
            {item.label}
          </a>
        ))}

        <p className={styles.mobileGroupTitle}>Memória & Catálogo</p>
        {secondaryNavLinks.map((item) => (
          <a
            key={`mobile-sec-${item.label}-${item.href}`}
            href={withBasePath(item.href)}
            aria-current={isActive(item.href) ? "page" : undefined}
            onClick={closeMobileMenu}
          >
            {item.label}
          </a>
        ))}

        <p className={styles.mobileGroupTitle}>Portal & Conta</p>
        <a
          href={withBasePath("/membro/")}
          aria-current={isActive("/membro/") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          Portal de Membros
        </a>
        <a
          href={withBasePath("/entrar/")}
          aria-current={isActive("/entrar/") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          Entrar
        </a>
        {isAdmin ? (
          <a
            href={withBasePath("/admin/")}
            aria-current={isActive("/admin/") ? "page" : undefined}
            onClick={closeMobileMenu}
          >
            Admin
          </a>
        ) : null}
      </nav>
    </header>
  );
}
