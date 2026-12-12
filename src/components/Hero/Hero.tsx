import Image from "next/image";
import { hubConfig } from "@/data/hub";
import { withBasePath } from "@/lib/basePath";
import { InspiraLogo } from "@/components/Logo/InspiraLogo";
import styles from "./Hero.module.css";

const BURST_TEXT = "BONITO-MS • BELO HORIZONTE • COLETIVO INSPIRA • ";

export function Hero() {
  return (
    <section id="inicio" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.stage}>
        <div className={styles.stageHeader}>
          <span className={styles.stageCode}>ARQ-01 · REGISTRO HISTÓRICO</span>
          <span className={styles.stageTag}>Bonito-MS</span>
        </div>

        <div className={styles.stageFrame}>
          <svg className={styles.nodes} viewBox="0 0 400 280" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M12 240 C 80 210, 140 250, 210 225 S 330 190, 390 220" />
              <path d="M10 42 C 90 18, 170 65, 255 34 S 350 22, 392 48" />
            </g>
            <g fill="currentColor">
              <circle cx="24" cy="236" r="4" />
              <circle cx="378" cy="222" r="4" />
              <circle cx="34" cy="36" r="3.5" />
              <circle cx="366" cy="42" r="4" />
            </g>
          </svg>
          <div className={styles.photoBox}>
            <Image
              src={withBasePath("/image/image1.png")}
              alt="Registro histórico de infância dos fundadores do Coletivo Inspira"
              fill
              sizes="(min-width: 960px) 42vw, 90vw"
              className={styles.background}
              priority
            />
          </div>
        </div>

        <p className={styles.stageCaption}>
          Amizade de infância em Bonito-MS — antes de virar coletivo, já era movimento.
        </p>
      </div>

      <div className={styles.copy}>
        <p className={styles.eyebrow}>{hubConfig.location}</p>
        <h1 id="hero-title" className={styles.heroLogo} aria-label="+INSPIRA">
          <InspiraLogo
            variant="full"
            animated
            className={styles.heroMasterSvg}
            aria-hidden
          />
        </h1>
        <p className={styles.lead}>Onde a natureza encontra a tecnologia.</p>
        <p className={styles.text}>
          Tecnologia, cultura, cuidado e diversidade conectando Bonito-MS a Belo Horizonte.
        </p>
        <div className={styles.actions}>
          <a href={withBasePath(hubConfig.manifestoPath)} className="button buttonSecondary">
            Ler o manifesto
          </a>
          <a href={withBasePath("/historia/")} className="button buttonPrimary">
            Explorar nossa história
          </a>
        </div>
      </div>

      <div className={styles.burst} aria-hidden="true">
        <svg viewBox="0 0 120 120" className={styles.burstShape}>
          <polygon
            fill="currentColor"
            points="60,4 68,38 96,14 78,46 116,46 84,62 112,92 74,76 78,114 60,84 42,114 46,76 8,92 36,62 4,46 42,46 24,14 52,38"
          />
        </svg>
        <svg viewBox="0 0 120 120" className={styles.burstRing}>
          <defs>
            <path id="burst-circle" d="M60,60 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0" />
          </defs>
          <text>
            <textPath href="#burst-circle">{BURST_TEXT}</textPath>
          </text>
        </svg>
        <span className={styles.burstPlus}>+</span>
      </div>
    </section>
  );
}
