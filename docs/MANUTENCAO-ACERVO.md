# Manual de Manutenção do Acervo e Catálogo

Este guia prático mostra como atualizar iniciativas, capítulos históricos e registros do Arquivo Vivo com segurança — tanto na base versionada do repositório quanto via Painel Administrativo (`/admin/`) e Supabase Storage (`arquivo-vivo`) — mantendo a consistência do catálogo central e protegendo a privacidade das pessoas. Para configurar o ambiente Supabase completo, consulte `docs/SUPABASE-SETUP-PT.md`.

---

## 1. Onde editar os dados

O catálogo possui uma camada de leitura ao vivo via Supabase (quando configurado) com fallback automático para os arquivos versionados em `src/data/`, tipados por `src/domain/types.ts` e consumidos pelos módulos `src/domain/catalog.ts` e `src/lib/catalogLive.ts`:

- **Via Painel Admin (`/admin/`):** após autenticação como administrador, é possível editar capítulos, criar/editar iniciativas (refletidas imediatamente na leitura ao vivo e em `/projetos/ver/?slug=<slug>`), subir fotos/PDFs curados para o bucket `arquivo-vivo`, gerenciar vínculos `capítulo ↔ acervo ↔ iniciativas` e aprovar envios do Portal de Membros (`/membro/`).
- **Via arquivos estáticos (fallback e seed em `supabase/migrations/20261212120110_seed_catalog.sql`):**

1. **`src/data/initiatives.ts`** (`readonly InitiativeRecord[]`):
   - Cadastro mestre das iniciativas do ecossistema.
   - Campos principais: `slug`, `title`, `eyebrow`, `kind` (`"projeto" | "produto" | "evento" | "iniciativa-historica" | "servico-comercial"`), `pillar` (`"Tecnologia" | "Cultura" | "Saude" | "Diversidade"`), `territory`, `yearLabel`, `status`, `epistemic`, `epistemicNote`, `featuredOnHome`, `externalHref`, `stack`, `summary`, `coverMediaId`, `sections`, `relatedSlugs`, `chapterNumbers`.
   - **Atenção:** `coverMediaId` deve apontar para um `id` válido existente em `src/data/archive.ts`.
   - Adapters como `src/data/hub.ts`, `src/data/events.ts` e `src/data/impact.ts` leem automaticamente desse catálogo; evite editar textos duplicados em componentes `.tsx`.

2. **`src/data/archive.ts`** (`readonly ArchiveItem[]`):
   - Registros exibidos no `/arquivo-vivo/`, nas galerias das fichas `/projetos/[slug]/` e nos capítulos de `/historia/`.
   - Nunca remova `preserveVintage: true` das fotografias históricas locais (`image1.png`, `image2.png`, `image3.png`).

3. **`src/data/chapters.ts`** (`readonly HistoryChapter[]`):
   - Os 7 capítulos da narrativa em `/historia/` (`#capitulo-01` a `#capitulo-07`).
   - Cada capítulo referencia listas válidas de `initiativeSlugs` e `archiveIds`, além de `epistemic` e `epistemicNote`.

---

## 2. Privacidade e higienização prévia (obrigatório)

O portal gera um site estático totalmente público. Antes de adicionar qualquer arquivo em `public/` ou qualquer texto nos arquivos `.ts`:

- **Documentos proibidos em `public/` e no bucket `arquivo-vivo`:** nunca commite arquivos `.xlsx`, `.xls`, `.csv`, `.pdf`, `.docx` ou `.eml` dentro de `public/`. No upload administrativo pelo `/admin/` (bucket `arquivo-vivo`), são aceitos **apenas** `image/jpeg`, `image/png`, `image/webp` e `application/pdf` (validados por *magic bytes* em `src/lib/mediaSanitizer.ts` e pela constraint `archive_allowed_mime` no Postgres). Planilhas de convidados, listas de presença, dados financeiros pessoais, formulários preenchidos, telefones privados, CPFs ou informações clínicas (especialmente em temas do `Coletivo Cuida`) **jamais** podem ir para o repositório público ou para o Storage.
- **Remoção obrigatória de metadados (EXIF / chunks de texto):**
  - **No repositório local (`public/image/`):** toda nova imagem `.png`, `.jpg` ou `.jpeg` colocada em `public/image/` precisa estar limpa antes do commit:
    - Em **PNG:** nenhum chunk `eXIf`, `tEXt`, `iTXt` ou `zTXt` pode permanecer no arquivo.
    - Em **JPEG:** nenhum marcador `APP1` (`0xFFE1`, onde ficam EXIF, GPS, modelo de câmera e autor) pode permanecer no arquivo.
    - Tanto os testes automatizados (`src/domain/catalog.test.ts`) quanto a auditoria do build (`scripts/verify-preview.mjs`) falham se qualquer arquivo em `public/` ou `out/` violar essas regras.
  - **No upload via Painel Admin (`/admin/`):** o sanitizador `stripImageMetadata()` (`src/lib/mediaSanitizer.ts`) remove automaticamente segmentos JPEG `APP1`..`APP15`/`COM` e chunks PNG/WebP antes de enviar a versão pública ao bucket `arquivo-vivo`, marcando `exif_stripped = true`.
- **Autorização, procedência e grau de confirmação (obrigatórios):** só publique fotografias, vídeos ou PDFs documentais com autorização expressa de uso, nota de autorização, procedência registrada, grau de confirmação (`confirmado`, `parcial` ou `em-apuracao`) e declaração de ausência de dados sensíveis (exigência aplicada tanto na UI do `/admin/` quanto pela constraint `archive_publish_guardrail` no Postgres). Na dúvida, mantenha o registro em `editorial-representation` até validação.
- **Fluxo de aprovação e privacidade de membros (`/membro/`):** novos cadastros de iniciativa feitos por membros ficam sempre `Pendente` até aprovação administrativa, e inscrições em projetos sociais ou manifestações de interesse nunca são publicadas no catálogo nem exibidas a outros membros.

---

## 3. Como estruturar novos registros no Arquivo Vivo (`src/data/archive.ts`)

Cada objeto `ArchiveItem` deve preencher os seguintes campos com precisão:

- **`id`:** identificador único em kebab-case com prefixo `arq-` (ex.: `arq-carnaboia-oficinas`).
- **`projectSlug`:** `slug` exato de uma iniciativa cadastrada em `src/data/initiatives.ts`.
- **`eventGroupId` e `eventGroupLabel`:** agrupam registros do mesmo evento ou série documental. A função `getArchiveEventSequence(itemId)` usa `eventGroupId` para montar a navegação `← Anterior` / `Próxima →` dentro do lightbox (`ArchiveLightbox.tsx`), garantindo que a sequência nunca misture eventos diferentes.
- **`year` e `yearDisplay`:** quando o ano é comprovado, informe o número em `year` (ex.: `2016`) e a string correspondente em `yearDisplay` (`"2016"`). Quando o ano ainda não foi confirmado, use `year: null` e `yearDisplay: "Ano a confirmar"`.
- **`territory`:** um dos valores permitidos (`"Bonito-MS"`, `"Belo Horizonte-MG"`, `"Bonito-MS e Belo Horizonte-MG"`, `"Digital"`, `"Rede Inspira"`).
- **`category`:** uma das 6 categorias do filtro (`"Festa e celebração"`, `"Oficina e bastidores"`, `"Documento e memória"`, `"Encontro e cuidado"`, `"Tecnologia e código"`, `"Território e natureza"`).
- **`epistemic` e `historicalRecord`:**
  - `"fato-comprovado"` — há documento datado, repositório, código ou fotografia comprovada.
  - `"memoria-relatada"` — relato consistente do grupo ainda sem documento datado completo.
  - `"hipotese-historica"` — registro em apuração aberta (ex.: `tarore`).
  - `historicalRecord: true` marca itens de acervo histórico no badge do card e do lightbox.
- **`chapterNumber` (opcional):** número de `1` a `7` ligando o item diretamente ao `#capitulo-0X` correspondente em `/historia/`.
- **`aspectHint`:** define a proporção visual no grid masonry de `/arquivo-vivo/` — escolha `"portrait"`, `"landscape"`, `"square"` ou `"wide"` conforme a orientação real da mídia ou da prancha.

---

## 4. Integração futura de fotos e vídeos curados (Google Drive / CDN permanente)

Quando a equipe concluir a curadoria de novas mídias externas autorizadas, **não cole links compartilhados do Google Photos**. O adaptador `src/domain/mediaAdapter.ts` (`resolveMedia`) bloqueia explicitamente padrões efêmeros (`lh*.googleusercontent.com`, `googleusercontent.com`, `photos.google.com`, `photos.app.goo.gl`) porque essas URLs expiram, quebram em exportações estáticas e podem vazar tokens temporários de sessão.

Para integrar mídias externas curadas de forma estável no futuro, use a variante `type: "external-curated"` de `MediaOrigin`:

```ts
media: {
  type: "external-curated",
  provider: "google-drive-curated", // ou "cdn-permanente" (inclui URLs públicas do bucket arquivo-vivo)
  stableId: "ID_ESTAVEL_DO_ARQUIVO_NO_DRIVE_OU_URL_PERMANENTE_NA_CDN",
  fallbackSrc: "/image/opcional-copia-local.jpg", // opcional, se houver espelho local
  posterSrc: "/image/opcional-poster-video.jpg", // recomendado para mediaType: "video"
  mediaType: "image", // "image" | "video" | "document" (para PDFs curados no Storage)
  width: 1200,
  height: 900,
}
```

Como `resolveMedia` trata essa entrada:
- Valida `stableId`, `fallbackSrc` e `posterSrc` com `assertSafeMediaReference`, recusando qualquer URL efêmera do Google Photos.
- Se `fallbackSrc` for informado, prioriza o espelho local com `withBasePath(fallbackSrc)`.
- Para `provider: "google-drive-curated"`, resolve para `https://drive.google.com/uc?export=view&id=<stableId>`.
- Para `provider: "cdn-permanente"`, usa diretamente a URL permanente informada em `stableId`.

---

## 5. Checklist antes de abrir PR

Antes de enviar qualquer alteração no acervo ou nas iniciativas, execute a verificação completa na raiz de `inspira.dev.br`:

```bash
npm run typecheck
npm test
npm run build
node scripts/verify-preview.mjs
```

No Windows PowerShell, execute em cadeia garantindo parada em caso de erro:

```powershell
npm run typecheck; if ($?) { npm test }; if ($?) { npm run build }; if ($?) { node scripts/verify-preview.mjs }
```

Só abra o PR quando **todos os 4 comandos** passarem sem avisos de tipos, sem falhas de rigor histórico/EXIF e com todas as rotas estáticas respondendo `200 OK` na prévia local.
