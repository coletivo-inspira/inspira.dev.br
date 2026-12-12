"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { withBasePath } from "@/lib/basePath";
import styles from "./SectionHistory.module.css";

export function SectionHistory() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const update = () => {
      const rect = node.getBoundingClientRect();
      const total = rect.height + window.innerHeight * 0.4;
      const seen = window.innerHeight * 0.7 - rect.top;
      setProgress(Math.min(1, Math.max(0, seen / total)));
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      id="sobre"
      ref={sectionRef}
      className={styles.section}
      aria-labelledby="history-title"
      style={{ ["--route" as string]: String(progress) }}
    >
      <svg className={styles.map} viewBox="0 0 1200 640" aria-hidden="true">
        <g className={styles.contours}>
          <path d="M-20 120 C 180 80, 280 200, 460 140 S 760 40, 980 160 S 1120 120, 1220 80" />
          <path d="M-20 220 C 160 180, 340 300, 520 230 S 820 140, 1220 250" />
          <path d="M-20 340 C 200 280, 380 420, 600 340 S 900 260, 1220 360" />
          <path d="M-20 470 C 220 420, 420 540, 680 460 S 980 400, 1220 500" />
        </g>
        <g className={styles.currents}>
          <path d="M40 530 C 210 490, 310 560, 490 505 S 830 430, 1140 470" />
          <path d="M80 95 C 240 60, 410 130, 620 85 S 920 30, 1150 95" />
        </g>
        <path
          className={styles.route}
          d="M120 470 C 280 430, 360 360, 520 390 S 780 250, 1040 180"
          pathLength={1}
        />
        <circle
          className={styles.marker}
          cx={120 + progress * 920}
          cy={470 - progress * 290}
          r="10"
        />
      </svg>

      <div className="section-container">
        <div className={styles.grid}>
          <div className={styles.content}>
            <p className="eyebrow">Nossa história</p>
            <h2 id="history-title">De Bonito-MS a Belo Horizonte.</h2>
            <p className={styles.lead}>
              Antes de sermos coletivo, a gente já era movimento: amigos de infância em
              Bonito-MS que voltaram e decidiram criar o que sentiam falta de encontrar.
            </p>
            <ol className={styles.milestones}>
              <li>
                <strong>Marco 01 · Bonito-MS e Rio Formoso</strong>
                Da playlist datada de 5 de julho de 2016 e das festas independentes às
                oficinas comunitárias do Carnabóia.
              </li>
              <li>
                <strong>Marco 02 · Belo Horizonte-MG e Rede Digital</strong>
                A energia do carnaval de rua no Meu Bloquinho somada às ferramentas abertas
                e frentes de cuidado.
              </li>
            </ol>
            <blockquote>“Seguimos fortes como as correntezas do Rio Formoso.”</blockquote>
            <div className={styles.actions}>
              <a className="button buttonPrimary" href={withBasePath("/historia/")}>
                Ler os 7 capítulos da história
              </a>
              <a className="button buttonSecondary" href={withBasePath("/arquivo-vivo/")}>
                Explorar Arquivo Vivo
              </a>
            </div>
          </div>

          <figure className={styles.gallery}>
            <div className={styles.mainFrame}>
              <Image
                src={withBasePath("/image/image2.png")}
                alt="Bandeira do Brasil com a palavra AMOR escrita à mão e inscrição COLETIVO — acervo Coletivo Inspira"
                width={387}
                height={289}
                className={styles.mainPhoto}
              />
            </div>
            <div className={styles.detailFrame}>
              <Image
                src={withBasePath("/image/image3.png")}
                alt="Mosaico de oficinas e bastidores do Carnabóia em Bonito-MS"
                width={239}
                height={289}
                className={styles.detailPhoto}
              />
            </div>
            <figcaption>Bonito-MS · acervo preservado</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
