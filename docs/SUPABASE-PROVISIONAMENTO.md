# Registro de provisionamento — 12/12/2026

- Projeto `coletivo-inspira` criado em São Paulo (sa-east-1), status ACTIVE_HEALTHY, URL https://wbudnllduhjewlxhxdzj.supabase.co.
- Cacia foi pausado (INACTIVE), não excluído. Vitrine Inspira preservado.
- As três migrações originais foram aplicadas via Supabase MCP; o banco tem 10 tabelas com RLS, 7 capítulos, 23 iniciativas, 27 itens de acervo, 133 vínculos (23 + 27 + 56 + 27), bucket arquivo-vivo público com 10 MiB e MIME allowlist.
- A quarta migração endurece privilégios de execução das funções.
- Teste SQL como anon confirmou leitura do catálogo. Teste transacional com três perfis fictícios confirmou criação de perfil, inscrição própria, isolamento entre membros, bloqueio de auto-promoção e leitura administrativa; rollback confirmado (zero usuários/perfis/inscrições).
- O workflow mantém a prévia estática independente e cria uma prévia live separada, verifica Data API pública/privada e usa somente uma chave publishable pública. Variáveis GitHub Actions podem sobrescrever os valores públicos padrão. Nenhuma chave de servidor foi incluída.
- Não houve deploy em main. Auth hospedado (URLs de redirecionamento, Google OAuth, SMTP e login real) e primeiro admin ainda precisam de configuração/teste no Dashboard; não foi possível configurar pelo conector atual. Ver guia SUPABASE-SETUP-PT.md.
- O linter apontou funções SECURITY DEFINER expostas. A migração revoga acesso público às funções de trigger e RPC de aprovação para anon; `is_admin()` é necessária às políticas RLS e a RPC de aprovação valida internamente o papel admin.
- Importante: o MCP atribuiu novas versões às três primeiras migrações remotas (20261212120102, 20261212120106, 20261212120110) apesar dos nomes locais 202612120001, 202612120002, 202612120003. Não rodar db push às cegas; reconciliar histórico com `supabase migration list` e `supabase migration repair` após conferir a equivalência. Quarta versão remota/local: 20261212120234.
- Arquivo Cacia: https://github.com/coletivo-inspira/bardacassia/tree/archive/supabase-cacia-20261212/docs/supabase-archive — inventário e migrações versionadas, não backup completo de dados reais. Não excluir até preservar backup privado.
