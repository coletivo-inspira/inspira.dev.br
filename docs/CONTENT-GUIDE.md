# Guia de Conteúdo do Hub

Este guia resume onde editar textos, projetos e memórias do hub do Coletivo Inspira (`inspira.dev.br`). Para regras detalhadas de privacidade, remoção de metadados (EXIF), estrutura do Arquivo Vivo, integração de mídias externas e operação ao vivo com Supabase, consulte também:

- `docs/SUPABASE-SETUP-PT.md` — passo a passo completo para configurar o Supabase, Auth (`/entrar/`), Portal de Membros (`/membro/`), Painel Admin (`/admin/`), migrações SQL e fallback estático.
- `docs/MANUTENCAO-ACERVO.md` — passo a passo operacional do catálogo, Storage `arquivo-vivo` e remoção automática de EXIF.
- `docs/PENDENCIAS-HISTORICAS.md` — lacunas em apuração e regras de rigor histórico.
- `docs/DECISOES-DESIGN-E-ARQUITETURA.md` — identidade visual (Brand Book), arquitetura ao vivo/fallback e prévia local.

---

## 1. Fonte única centralizada

Todo o conteúdo recorrente de iniciativas, memória e linha do tempo foi centralizado em três arquivos sob `src/data/`, integrados pelo módulo `src/domain/catalog.ts`:

- **`src/data/initiatives.ts`:** inventário central das iniciativas (`InitiativeRecord[]`) e constante `HUDI_PAGES_URL`.
- **`src/data/archive.ts`:** acervo do Arquivo Vivo (`ArchiveItem[]`) com fotografias locais preservadas e pranchas editoriais (`<EditorialPlate />`).
- **`src/data/chapters.ts`:** os 7 capítulos da narrativa em `/historia/` (`HistoryChapter[]`).

Os arquivos abaixo funcionam como **adapters** ou configurações complementares alimentadas pelo catálogo central — não replique cards nem invente números manualmente em arquivos `.tsx`:

- **`src/data/hub.ts`:** `hubConfig` (endereços oficiais, redes e rotas), os 4 `pillars` (`Tecnologia`, `Cultura`, `Saude`, `Diversidade`), `participationPaths`, `solutionsOffers` e o adapter `projects` (vitrine da home).
- **`src/data/events.ts`:** adapter `culturalEvents` derivado das iniciativas do pilar `Cultura`.
- **`src/data/impact.ts`:** adapter `impactMetrics` com a contagem automática de iniciativas do catálogo.
- **`src/data/navigation.ts`:** links da navegação principal (`mainNavLinks`), secundária (`secondaryNavLinks`) e filtros da vitrine (`projectFilterLinks`).

---

## 2. Adicionar ou atualizar uma iniciativa (repositório ou Painel Admin)

Há dois caminhos compatíveis entre si:

- **Via catálogo ao vivo (Supabase + Painel Admin):** membros autenticados podem propor iniciativas pelo Portal de Membros (`/membro/`), que entram com status `Pendente` e privacidade garantida por RLS; após revisão e aprovação em `/admin/` (ou criação direta pelo administrador), a iniciativa passa a aparecer imediatamente na leitura ao vivo e ganha ficha dedicada na rota `/projetos/ver/?slug=<slug>`. Veja `docs/SUPABASE-SETUP-PT.md`.
- **Via catálogo versionado estático (fallback e seed):** para atualizar a base estática do repositório (e o seed em `supabase/migrations/20261212120110_seed_catalog.sql`), siga os passos abaixo:

1. Cadastre primeiro o registro de mídia (ou prancha `"editorial-representation"`) correspondente em `src/data/archive.ts`.
2. Inclua ou edite o objeto em `src/data/initiatives.ts`:

```ts
{
  slug: "slug-unico",
  title: "Nome da iniciativa",
  eyebrow: "Categoria curta",
  kind: "projeto", // "projeto" | "produto" | "evento" | "iniciativa-historica" | "servico-comercial"
  pillar: "Saude", // "Tecnologia" | "Cultura" | "Saude" | "Diversidade"
  territory: "Bonito-MS",
  yearLabel: "2024 – Em desenvolvimento",
  status: "Em desenvolvimento", // "Ativo" | "Em desenvolvimento" | "Concluído" | "Sazonal" | "Histórico" | "A confirmar"
  epistemic: "fato-comprovado", // "fato-comprovado" | "memoria-relatada" | "hipotese-historica"
  featuredOnHome: false, // apenas c/ curadoria na home (canto-dos-passaros, olhares, hudi-pages)
  summary: "Descrição objetiva da iniciativa.",
  coverMediaId: "arq-id-correspondente",
  sections: {
    oQueE: "O que é a iniciativa em linguagem direta.",
    situacaoAtual: "Situação real verificada hoje.",
  },
  relatedSlugs: ["outro-slug-valido"],
  chapterNumbers: [6],
}
```

> **Atenção:** se adicionar uma nova iniciativa ou alterar os destaques da home (`featuredOnHome`), lembre-se de conferir os testes em `src/domain/catalog.test.ts` e a lista de rotas em `scripts/verify-preview.mjs` caso o conjunto de slugs mude.

---

## 3. Checklist editorial (voz + rigor)

1. **Voz do coletivo (`#voz`):** tom acolhedor, vibrante, técnico-acessível e afetivo (`"a gente"`, `"nossa rede"`, frases diretas e sem clichês corporativos ou promessas sem evidência).
2. **Tamanho e clareza:** título com grafia oficial (ideal até ~40 caracteres) e `summary` objetivo com uma ideia principal (ideal até ~180 caracteres).
3. **Honestidade histórica:** não preencha datas incertas, premiações não comprovadas ou vínculos entre projetos diferentes sem fonte documental (veja `docs/PENDENCIAS-HISTORICAS.md`).
4. **Seções vazias:** omita chaves não apuradas dentro de `sections` — as páginas `/projetos/[slug]/` e `/projetos/ver/` escondem automaticamente o que ainda não existe.
5. **Privacidade, aprovação e mídia limpa:** nunca suba documentos sensíveis (planilhas de convidados, dados financeiros, dados clínicos ou formulários preenchidos) nem imagens com metadados EXIF/GPS/autor (veja `docs/MANUTENCAO-ACERVO.md`). Inscrições em projetos sociais e manifestações de interesse feitas em `/membro/` nunca são publicadas no catálogo público.
6. **Validação obrigatória antes do commit:**

```bash
npm run typecheck
npm test
npm run build
node scripts/verify-preview.mjs
```
