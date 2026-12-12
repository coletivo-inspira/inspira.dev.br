import type { Metadata } from "next";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { withBasePath } from "@/lib/basePath";
import institutional from "../institutional.module.css";
import styles from "./Manifesto.module.css";

export const metadata: Metadata = {
  title: "Manifesto | Coletivo Inspira",
  description:
    "Antes de sermos coletivo, a gente já era movimento. Manifesto, voz e valores do Coletivo Inspira — de Bonito-MS a Belo Horizonte.",
};

const MANIFESTO_VALUES = [
  {
    code: "01",
    name: "Tecnologia",
    tone: "lime",
    summary:
      "Ferramenta para dar autonomia e endereço próprio na internet — nunca um fim distante de quem vive o território.",
  },
  {
    code: "02",
    name: "Cultura",
    tone: "base",
    summary:
      "Festa, cinema, fotografia, oficinas e carnaval de rua como linguagens legítimas de expressão, encontro e presença.",
  },
  {
    code: "03",
    name: "Cuidado",
    tone: "mint",
    summary:
      "Acolher é escolha política e cotidiana. A gente não precisa passar por cima de ninguém para construir algo consistente.",
  },
  {
    code: "04",
    name: "Diversidade",
    tone: "base",
    summary:
      "Espaços seguros para mulheres e múltiplas vivências ocuparem tecnologia, cultura e criação com protagonismo real.",
  },
  {
    code: "05",
    name: "Pertencimento",
    tone: "base",
    summary:
      "Raiz viva sem romantização: a gente pertence à natureza e constrói laços que fazem sentido para quem fica e para quem chega.",
  },
  {
    code: "06",
    name: "Territórios",
    tone: "mint",
    summary:
      "Do Rio Formoso em Bonito-MS às ruas de Belo Horizonte-MG, cada lugar traz sotaque, urgência e inventividade próprios.",
  },
  {
    code: "07",
    name: "Experimentação",
    tone: "base",
    summary:
      "O futuro não vem pronto. A gente desmonta, testa protótipos, erra com honestidade, aprende na prática e recomeça.",
  },
  {
    code: "08",
    name: "Conhecimento compartilhado",
    tone: "lime",
    summary:
      "Saber é para espalhar, não para guardar em pedestal. Código aberto, oficinas de bastidores e troca horizontal.",
  },
] as const;

export default function ManifestoPage() {
  return (
    <SiteShell>
      <article className={institutional.page}>
        <div className="section-container">
          <header className={styles.heroBlock}>
            <div>
              <p className="eyebrow">Manifesto · Voz e princípios</p>
              <h1>Antes de sermos coletivo, a gente já era movimento.</h1>
              <p className={institutional.lead}>
                A gente não nasceu para seguir roteiro pronto nem manual corporativo.
                Nasceu do encontro entre amigos de infância em Bonito-MS, da música que
                abriu pista, da curiosidade de inventar e da vontade de cuidar de quem
                caminha junto.
              </p>
            </div>

            <aside className={styles.attitudeBox} aria-label="Atitude do coletivo">
              <p className={styles.attitudeEyebrow}>Nossa atitude</p>
              <h2>Inquietos por natureza.</h2>
              <p>
                Rebeldia com propósito: questionar para construir, nunca para excluir.
              </p>
              <p>Inspira. Não se acomoda.</p>
            </aside>
          </header>

          <section className={styles.narrativeSection} aria-labelledby="manifesto-narrativa">
            <div className={styles.narrativeBody}>
              <h2 id="manifesto-narrativa" className="sr-only">
                Texto do manifesto
              </h2>
              <p>
                <strong>
                  Antes de sermos coletivo, a gente já era movimento.
                </strong>{" "}
                Crescemos ouvindo a água correr no Rio Formoso e sentindo que o nosso
                lugar no mundo também podia gerar cultura, código, festa e abrigo.
                Quando voltávamos os olhos para a própria cidade, faltavam espaços onde
                juventude, arte e tecnologia pudessem conversar sem pedir licença.
              </p>
              <p>
                Então a gente começou pelo que tinha nas mãos: uma playlist em julho de
                2016, festas independentes, sessões de filmes, encontros de troca e
                cadernos de ideias. Não era improviso vazio — era{" "}
                <strong>experimentação</strong> afetiva para descobrir como transformar
                vontade em prática coletiva.
              </p>
              <p>
                Com o tempo, a correnteza ficou mais funda. Em Bonito-MS, oficinas e
                bastidores do Carnabóia mostraram que celebrar também é organizar
                comunidade. Quando parte da rede ganhou as ruas de Belo Horizonte-MG no
                Meu Bloquinho, não abandonamos a raiz: somamos <strong>territórios</strong>{" "}
                distintos em uma mesma travessia.
              </p>
              <p>
                A gente acredita na <strong>tecnologia</strong> sem perder a humanidade.
                Na <strong>cultura</strong> como direito de existir e celebrar. No{" "}
                <strong>cuidado</strong> e na <strong>diversidade</strong> como base de
                qualquer entrega — porque sem gente inteira e acolhida não existe código
                que se sustente.
              </p>
              <p>
                Também levamos a memória a sério. Documentar o que já aconteceu, assumir
                datas comprovadas e deixar claro o que ainda está em apuração faz parte
                do nosso jeito transparente de construir <strong>pertencimento</strong> e{" "}
                <strong>conhecimento compartilhado</strong>.
              </p>
            </div>

            <aside aria-label="Fluxo do Rio Formoso">
              <svg
                viewBox="0 0 420 340"
                className={styles.riverDivider}
                role="img"
                aria-label="Ilustração das correntezas do Rio Formoso conectando Bonito-MS a Belo Horizonte-MG"
              >
                <rect
                  x="2"
                  y="2"
                  width="416"
                  height="336"
                  fill="#F7F7F4"
                  stroke="#133824"
                  strokeWidth="2.5"
                />
                <g fill="none" stroke="#133824" strokeWidth="1.5" opacity="0.22">
                  <path d="M16 74 C 110 38, 170 112, 265 68 S 360 36, 404 72" />
                  <path d="M16 144 C 120 108, 185 178, 285 138 S 365 108, 404 142" />
                  <path d="M16 214 C 110 180, 190 248, 290 212 S 360 180, 404 218" />
                </g>
                <path
                  d="M44 268 C 126 238, 168 156, 232 164 S 316 120, 368 68"
                  fill="none"
                  stroke="#A3E5C2"
                  strokeWidth="18"
                  strokeLinecap="square"
                />
                <path
                  d="M44 268 C 126 238, 168 156, 232 164 S 316 120, 368 68"
                  fill="none"
                  stroke="#F05D23"
                  strokeWidth="3.5"
                  strokeDasharray="8 6"
                />
                <rect x="30" y="254" width="28" height="28" fill="#BAFF29" stroke="#133824" strokeWidth="2.5" />
                <text x="70" y="274" fill="#133824" fontSize="13" fontWeight="800">
                  BONITO-MS · RIO FORMOSO
                </text>
                <rect x="354" y="54" width="28" height="28" fill="#E5A93C" stroke="#133824" strokeWidth="2.5" />
                <text x="196" y="44" fill="#133824" fontSize="13" fontWeight="800">
                  BELO HORIZONTE-MG
                </text>
              </svg>
            </aside>
          </section>

          <section className={styles.valuesSection} aria-labelledby="valores-title">
            <div className={styles.valuesHeading}>
              <p className="eyebrow">Oito valores em movimento</p>
              <h2 id="valores-title">O que sustenta a nossa rede</h2>
              <p>
                Cada projeto do hub — aberto ou sazonal, digital ou presencial — nasce do
                atrito criativo entre estes oito compromissos.
              </p>
            </div>

            <div className={styles.valuesGrid}>
              {MANIFESTO_VALUES.map((value) => (
                <article
                  key={value.code}
                  className={styles.valueCard}
                  data-tone={value.tone}
                >
                  <div className={styles.valueMeta}>
                    <span>Valor {value.code}</span>
                    <span>+Inspira</span>
                  </div>
                  <h3>{value.name}</h3>
                  <p>{value.summary}</p>
                </article>
              ))}
            </div>
          </section>

          <section className={styles.closingBand} aria-label="Encerramento do manifesto">
            <p className={styles.closingQuote}>
              “Seguimos fortes como as correntezas do Rio Formoso.”
            </p>
            <p className={styles.closingNote}>
              Levamos a qualidade a sério, sem precisar vestir armadura o tempo inteiro.
              A gente cria, questiona, celebra, documenta e continua abrindo caminho para
              quem chega junto.
            </p>
            <div className={institutional.actions}>
              <a className="button buttonPrimary" href={withBasePath("/historia/")}>
                Ler os 7 capítulos da história
              </a>
              <a className="button buttonSecondary" href={withBasePath("/arquivo-vivo/")}>
                Visitar o Arquivo Vivo
              </a>
              <a className="button buttonSecondary" href={withBasePath("/projetos/")}>
                Explorar todos os projetos
              </a>
            </div>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
