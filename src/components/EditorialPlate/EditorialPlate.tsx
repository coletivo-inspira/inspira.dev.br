import type { ResolvedMedia } from "@/domain/mediaAdapter";
import styles from "./EditorialPlate.module.css";

export interface EditorialPlateProps {
  media: ResolvedMedia;
  alt: string;
  title?: string;
  badgeText?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  variant?: "card" | "hero" | "lightbox";
}

type EditorialMotif = Extract<
  ResolvedMedia,
  { kind: "editorial-representation" }
>["motif"];

function MotifArtwork({
  motif,
  alt,
}: {
  motif: EditorialMotif;
  alt: string;
}) {
  if (motif === "correntezas") {
    return (
      <svg
        viewBox="0 0 480 220"
        className={styles.motifSvg}
        role="img"
        aria-label={alt}
      >
        <g fill="none" stroke="var(--plate-ink)" strokeWidth="1.5" opacity="0.22">
          <path d="M-10 46 C 90 12, 170 86, 270 48 S 410 18, 495 58" />
          <path d="M-10 92 C 110 56, 180 132, 290 92 S 405 52, 495 96" />
          <path d="M-10 144 C 100 108, 190 184, 305 142 S 415 104, 495 148" />
          <path d="M-10 188 C 120 160, 210 212, 320 182 S 420 156, 495 190" />
        </g>
        <path
          d="M22 164 C 108 134, 162 72, 248 98 S 372 152, 458 64"
          fill="none"
          stroke="var(--plate-accent)"
          strokeWidth="6"
          strokeLinecap="square"
        />
        <path
          d="M22 164 C 108 134, 162 72, 248 98 S 372 152, 458 64"
          fill="none"
          stroke="var(--plate-ink)"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <rect x="16" y="156" width="14" height="14" fill="var(--plate-ink)" />
        <rect x="241" y="91" width="14" height="14" fill="var(--plate-surface)" stroke="var(--plate-ink)" strokeWidth="2" />
        <rect x="451" y="57" width="14" height="14" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2" />
      </svg>
    );
  }

  if (motif === "tipografico") {
    return (
      <svg
        viewBox="0 0 480 220"
        className={styles.motifSvg}
        role="img"
        aria-label={alt}
      >
        <g stroke="var(--plate-ink)" strokeWidth="1" opacity="0.18">
          <line x1="0" y1="55" x2="480" y2="55" />
          <line x1="0" y1="110" x2="480" y2="110" />
          <line x1="0" y1="165" x2="480" y2="165" />
          <line x1="120" y1="0" x2="120" y2="220" />
          <line x1="240" y1="0" x2="240" y2="220" />
          <line x1="360" y1="0" x2="360" y2="220" />
        </g>
        <rect x="32" y="34" width="88" height="88" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2.5" />
        <path
          d="M68 48 H84 V70 H106 V86 H84 V108 H68 V86 H46 V70 H68 Z"
          fill="var(--plate-ink)"
        />
        <rect x="148" y="34" width="298" height="32" fill="var(--plate-ink)" />
        <rect x="148" y="82" width="212" height="18" fill="var(--plate-surface)" stroke="var(--plate-ink)" strokeWidth="2" />
        <rect x="148" y="114" width="298" height="10" fill="var(--plate-ink)" opacity="0.28" />
        <rect x="32" y="146" width="414" height="40" fill="var(--plate-surface)" stroke="var(--plate-ink)" strokeWidth="2" />
        <line x1="48" y1="166" x2="220" y2="166" stroke="var(--plate-ink)" strokeWidth="4" />
        <circle cx="412" cy="166" r="10" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2" />
      </svg>
    );
  }

  if (motif === "cartaz-historico") {
    return (
      <svg
        viewBox="0 0 480 220"
        className={styles.motifSvg}
        role="img"
        aria-label={alt}
      >
        <rect
          x="26"
          y="22"
          width="428"
          height="176"
          fill="var(--plate-surface)"
          stroke="var(--plate-ink)"
          strokeWidth="2.5"
        />
        <line
          x1="330"
          y1="22"
          x2="330"
          y2="198"
          stroke="var(--plate-ink)"
          strokeWidth="2"
          strokeDasharray="6 5"
        />
        <circle cx="330" cy="22" r="9" fill="var(--plate-bg)" stroke="var(--plate-ink)" strokeWidth="2" />
        <circle cx="330" cy="198" r="9" fill="var(--plate-bg)" stroke="var(--plate-ink)" strokeWidth="2" />
        <rect x="46" y="42" width="262" height="34" fill="var(--plate-ink)" />
        <rect x="46" y="92" width="194" height="18" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2" />
        <rect x="46" y="126" width="256" height="10" fill="var(--plate-ink)" opacity="0.35" />
        <rect x="46" y="148" width="212" height="10" fill="var(--plate-ink)" opacity="0.22" />
        <polygon
          points="392,58 400,82 426,82 405,96 413,122 392,107 371,122 379,96 358,82 384,82"
          fill="var(--plate-accent)"
          stroke="var(--plate-ink)"
          strokeWidth="2"
        />
        <rect x="352" y="144" width="80" height="28" fill="var(--plate-bg)" stroke="var(--plate-ink)" strokeWidth="2" />
      </svg>
    );
  }

  if (motif === "rede-nos") {
    return (
      <svg
        viewBox="0 0 480 220"
        className={styles.motifSvg}
        role="img"
        aria-label={alt}
      >
        <g fill="none" stroke="var(--plate-ink)" strokeWidth="2">
          <path d="M74 152 C 136 146, 152 62, 224 72" />
          <path d="M224 72 C 292 80, 316 154, 404 128" />
          <path d="M74 66 C 148 92, 184 158, 286 158" />
          <path d="M224 72 L 286 158 L 392 52" />
        </g>
        <rect x="58" y="50" width="32" height="32" fill="var(--plate-surface)" stroke="var(--plate-ink)" strokeWidth="2.5" />
        <rect x="58" y="136" width="32" height="32" fill="var(--plate-ink)" />
        <rect x="204" y="52" width="40" height="40" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2.5" />
        <path d="M220 60 H228 V68 H236 V76 H228 V84 H220 V76 H212 V68 H220 Z" fill="var(--plate-ink)" />
        <circle cx="286" cy="158" r="18" fill="var(--plate-surface)" stroke="var(--plate-ink)" strokeWidth="2.5" />
        <rect x="378" y="38" width="28" height="28" fill="var(--plate-secondary)" stroke="var(--plate-ink)" strokeWidth="2.5" />
        <rect x="388" y="112" width="32" height="32" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2.5" />
      </svg>
    );
  }

  // "territorio"
  return (
    <svg
      viewBox="0 0 480 220"
      className={styles.motifSvg}
      role="img"
      aria-label={alt}
    >
      <g fill="none" stroke="var(--plate-ink)" strokeWidth="1.4" opacity="0.24">
        <path d="M18 176 C 110 120, 175 194, 276 132 S 396 86, 464 114" />
        <path d="M18 134 C 118 82, 188 152, 284 92 S 398 48, 464 76" />
        <path d="M18 90 C 128 42, 200 108, 294 52 S 400 16, 464 40" />
      </g>
      <path
        d="M68 166 Q 170 156 238 112 T 412 58"
        fill="none"
        stroke="var(--plate-accent)"
        strokeWidth="5"
      />
      <path
        d="M68 166 Q 170 156 238 112 T 412 58"
        fill="none"
        stroke="var(--plate-ink)"
        strokeWidth="2"
        strokeDasharray="5 5"
      />
      <circle cx="68" cy="166" r="11" fill="var(--plate-surface)" stroke="var(--plate-ink)" strokeWidth="2.5" />
      <circle cx="238" cy="112" r="9" fill="var(--plate-secondary)" stroke="var(--plate-ink)" strokeWidth="2.5" />
      <rect x="398" y="44" width="28" height="28" fill="var(--plate-accent)" stroke="var(--plate-ink)" strokeWidth="2.5" />
    </svg>
  );
}

export function EditorialPlate({
  media,
  alt,
  title,
  badgeText,
  className = "",
  priority = false,
  sizes,
  variant = "card",
}: EditorialPlateProps) {
  const rootClasses = [
    styles.plate,
    styles[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (media.kind === "editorial-representation") {
    const extraBadge =
      badgeText && badgeText.trim() && badgeText.trim() !== "Representação editorial"
        ? badgeText.trim()
        : null;
    return (
      <figure
        className={`${rootClasses} ${styles.editorial}`}
        data-palette={media.palette}
        title={title}
      >
        <div className={styles.editorialTop}>
          <span className={styles.code}>{media.code}</span>
          <div className={styles.badgeGroup}>
            <span className={styles.badge}>Representação editorial</span>
            {extraBadge ? (
              <span className={styles.metaBadge}>{extraBadge}</span>
            ) : null}
          </div>
        </div>

        <div className={styles.artworkWrap}>
          <MotifArtwork motif={media.motif} alt={alt} />
        </div>

        <figcaption className={styles.editorialCaption}>
          <strong className={styles.headline}>{media.headline}</strong>
          <span className={styles.note}>{media.note}</span>
        </figcaption>
      </figure>
    );
  }

  if (media.mediaType === "document") {
    return (
      <figure className={`${rootClasses} ${styles.documentFigure}`} title={title}>
        <div className={styles.mediaTop}>
          <span className={styles.badge}>{badgeText ?? "Documento"}</span>
          <span className={styles.metaBadge}>PDF / Acervo</span>
        </div>
        <div className={styles.documentFrame}>
          <div className={styles.documentIconWrap} aria-hidden="true">
            <svg viewBox="0 0 64 76" className={styles.documentSvg}>
              <path
                d="M8 4 H40 L56 20 V72 H8 Z"
                fill="var(--plate-surface)"
                stroke="var(--plate-ink)"
                strokeWidth="3"
              />
              <path
                d="M40 4 V20 H56"
                fill="var(--plate-accent)"
                stroke="var(--plate-ink)"
                strokeWidth="3"
              />
              <line x1="16" y1="34" x2="48" y2="34" stroke="var(--plate-ink)" strokeWidth="3" />
              <line x1="16" y1="45" x2="48" y2="45" stroke="var(--plate-ink)" strokeWidth="3" />
              <line x1="16" y1="56" x2="36" y2="56" stroke="var(--plate-ink)" strokeWidth="3" />
            </svg>
          </div>
          <div className={styles.documentMeta}>
            <strong className={styles.documentTitle}>{title ?? alt}</strong>
            <span className={styles.documentHint}>
              Documento curado preservado no Arquivo Vivo
            </span>
          </div>
          <a
            href={media.src}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.documentLink}
            aria-label={`Abrir documento ${title ?? alt} em nova aba`}
          >
            Abrir documento (PDF) ↗
          </a>
        </div>
      </figure>
    );
  }

  if (media.mediaType === "video") {
    return (
      <figure className={`${rootClasses} ${styles.mediaFigure}`} title={title}>
        {badgeText ? (
          <div className={styles.mediaTop}>
            <span className={styles.badge}>{badgeText}</span>
          </div>
        ) : null}
        <div className={styles.mediaFrame}>
          <video
            controls
            playsInline
            preload="metadata"
            poster={media.posterSrc}
            src={media.src}
            className={styles.video}
            aria-label={alt}
          />
        </div>
      </figure>
    );
  }

  const preserveVintage =
    media.kind === "local" && media.preserveVintage;
  const resolvedBadge =
    badgeText ?? (preserveVintage ? "Registro preservado" : undefined);

  return (
    <figure
      className={`${rootClasses} ${styles.mediaFigure} ${
        preserveVintage ? styles.vintage : ""
      }`}
      title={title}
    >
      {resolvedBadge ? (
        <div className={styles.mediaTop}>
          <span className={styles.badge}>{resolvedBadge}</span>
        </div>
      ) : null}
      <div className={styles.mediaFrame}>
        <img
          src={media.src}
          alt={alt}
          width={media.width}
          height={media.height}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          sizes={sizes}
          className={preserveVintage ? styles.containImage : styles.image}
        />
      </div>
    </figure>
  );
}
