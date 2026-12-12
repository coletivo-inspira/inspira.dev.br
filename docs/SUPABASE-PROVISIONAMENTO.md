# Registro de provisionamento — 12/12/2026

- Projeto `coletivo-inspira` criado em São Paulo (sa-east-1), status ACTIVE_HEALTHY, URL https://wbudnllduhjewlxhxdzj.supabase.co.
- Cacia foi pausado (INACTIVE), não excluído. Vitrine Inspira preservado.
- As três migrações originais foram aplicadas via Supabase MCP; o banco tem 10 tabelas com RLS, 7 capítulos, 23 iniciativas, 27 itens de acervo, 133 vínculos (23 + 27 + 56 + 27), bucket arquivo-vivo público com 10 MiB e MIME allowlist.
- A quarta migração endurece privilégios de execução das funções.
- Teste SQL como anon confirmou leitura do catálogo. Teste transacional com três perfis fictícios confirmou criação de perfil, inscrição própria, isolamento entre membros, bloqueio de auto-promoção e leitura administrativa; rollback confirmado (zero usuários/perfis/inscrições).
- O workflow mantém a prévia estática independente e cria uma prévia live separada, verifica Data API pública/privada e usa somente uma chave publishable pública. Variáveis GitHub Actions podem sobrescrever os valores públicos padrão. Nenhuma chave de servidor foi incluída.
- Não houve deploy em main. Auth hospedado (URLs de redirecionamento, Google OAuth, SMTP e login real) e primeiro admin ainda precisam de configuração/teste no Dashboard; não foi possível configurar pelo conector atual. Ver guia SUPABASE-SETUP-PT.md.
- O linter apontou funções SECURITY DEFINER expostas. A migração revoga acesso público às funções de trigger e RPC de aprovação para anon; `is_admin()` é necessária às políticas RLS e a RPC de aprovação valida internamente o papel admin.
- Histórico reconciliado sem reexecutar SQL: as quatro migrações remotas foram comparadas integralmente com os arquivos SQL (igualdade exata confirmada). Os três primeiros arquivos foram renomeados para as versões remotas 20261212120102, 20261212120106, 20261212120110; quarta versão 20261212120234. Não há necessidade de alterar a tabela de histórico nem repetir o seed.
- Arquivo Cacia: https://github.com/coletivo-inspira/bardacassia/tree/archive/supabase-cacia-20261212/docs/supabase-archive — inventário e migrações versionadas, não backup completo de dados reais. Não excluir até preservar backup privado.

## Validação adicional — 12/12/2026
- CI 48972115774 concluído com sucesso: 125 testes, typecheck, gate estático, Data API real (7 tabelas públicas lidas e 3 privadas bloqueadas para anon), build conectado de 38 páginas. Prévia live: https://github.com/coletivo-inspira/inspira.dev.br/actions/runs/48972115774/artifacts/16616226284.
- RPC de aprovação testada diretamente no banco em transação: membro bloqueado, admin aprova iniciativa e prancha, aprovação idempotente e visibilidade pública verificadas. Rollback confirmado: 0 usuários/submissões, 23 iniciativas e 27 itens. Sem dados fictícios persistidos.
- Auth hospedado e upload de arquivo pela API Storage com usuário autenticado ainda dependem de configuração/credenciais reais. O teste SQL de RLS não equivale a um login OAuth ou upload de bytes.
