import type { HistoryChapter } from "@/domain/types";

/**
 * Linha narrativa em 7 capítulos da história do Coletivo Inspira.
 * Cada capítulo mantém separação explícita entre fatos comprovados, memória relatada e lacunas em apuração.
 */
export const historyChapters: readonly HistoryChapter[] = [
  {
    number: 1,
    code: "01",
    anchorId: "capitulo-01",
    title: "De onde viemos",
    periodLabel: "Raízes em Bonito-MS",
    timelineMark: "Raízes",
    summary:
      "Infância compartilhada, banhos no Rio Formoso e o desejo de criar na própria cidade o que a gente sentia falta de encontrar.",
    narrative: [
      "Antes de existir site, marca ou repositório no GitHub, existia um grupo de amigos crescendo em Bonito-MS — entre o cotidiano do interior e a força das águas do Rio Formoso.",
      "A paisagem nunca foi cenário distante: a correnteza virou metáfora prática para a forma como a gente aprende, troca e se movimenta sem perder a raiz.",
    ],
    epistemic: "memoria-relatada",
    epistemicNote:
      "Relato fundacional baseado na memória compartilhada dos fundadores; fotografia local preservada no acervo com ano exato em confirmação.",
    initiativeSlugs: ["passeios-e-experiencias-em-bonito"],
    archiveIds: ["arq-rio-formoso-raiz", "arq-passeios-bonito"],
  },
  {
    number: 2,
    code: "02",
    anchorId: "capitulo-02",
    title: "Quando tudo começou",
    periodLabel: "2016 · Festa Inspira",
    timelineMark: "2016",
    summary:
      "A playlist 'INSPIRA - BONITO MS' de 5 de julho de 2016 e os primeiros encontros festivos no Sítio Água Santa.",
    narrative: [
      "O primeiro marco temporal comprovado no acervo é a playlist 'INSPIRA - BONITO MS', criada em 5 de julho de 2016. A música e a pista de dança foram o jeito mais direto de reunir gente curiosa em Bonito-MS.",
      "Um ingresso físico preservado registra uma edição marcada para 16/07 às 22h no Sítio Água Santa. Por rigor documental, mantemos explícito que o ano exato desse ingresso ainda está em confirmação.",
    ],
    epistemic: "fato-comprovado",
    epistemicNote:
      "Playlist datada de 05/07/2016 comprovada; ingresso físico de 16/07 às 22h no Sítio Água Santa com ano exato ainda em confirmação.",
    initiativeSlugs: ["festa-inspira"],
    archiveIds: [
      "arq-festa-playlist",
      "arq-festa-ingresso",
      "arq-encontro-bonito-cultura",
    ],
  },
  {
    number: 3,
    code: "03",
    anchorId: "capitulo-03",
    title: "Aprendendo a fazer juntos",
    periodLabel: "Dezembro de 2019 · Ciclo de frentes culturais",
    timelineMark: "2019–20",
    summary:
      "A pasta 'Projeto INSPIRA 2020', datada de dezembro de 2019, e experiências independentes de cinema, trocas, práticas corporais e escuta.",
    narrative: [
      "Em dezembro de 2019, uma pasta batizada de 'Projeto INSPIRA 2020' organizou ideias para ampliar o que antes acontecia apenas em festas pontuais.",
      "Ao redor desse ciclo aparecem memórias de sessões de filmes (sem nome oficial confirmado), encontros de desapego, práticas de yoga e conversas entre mulheres viajantes — mantidos no arquivo como experiências próprias de sua época, sem forçar continuidade artificial com frentes atuais.",
    ],
    epistemic: "fato-comprovado",
    epistemicNote:
      "Pasta 'Projeto INSPIRA 2020' comprovada em dezembro de 2019; iniciativas paralelas documentadas como memória relatada sem vínculos presumidos.",
    initiativeSlugs: [
      "projeto-inspira-2020",
      "cinema-e-sessoes-de-filmes",
      "desapego",
      "yoga-em-bonito",
      "mulheres-viajantes",
    ],
    archiveIds: [
      "arq-projeto-2020-capa",
      "arq-cinema-sessoes",
      "arq-desapego",
      "arq-yoga-bonito",
      "arq-mulheres-viajantes",
    ],
  },
  {
    number: 4,
    code: "04",
    anchorId: "capitulo-04",
    title: "A gente virou coletivo",
    periodLabel: "2024 · Carnabóia e Desafio Liga Jovem",
    timelineMark: "2024",
    summary:
      "Oficinas, bastidores do Carnabóia em Bonito-MS e participação no Desafio Liga Jovem em agosto de 2024.",
    narrative: [
      "Em 2024, o movimento ganha corpo mais definido como coletivo multidisciplinar. No Carnabóia, o foco foi além da festa: oficinas preparatórias e bastidores abertos mostraram a força de fazer junto.",
      "Em agosto de 2024, a participação no Desafio Liga Jovem ajudou a amadurecer projetos com olhar de impacto social e prototipação digital, registrada aqui exatamente pelo que foi: aprendizado prático em campo.",
    ],
    epistemic: "fato-comprovado",
    epistemicNote:
      "Oficinas do Carnabóia e participação no Desafio Liga Jovem (agosto de 2024) documentadas apenas pela experiência de participação, sem reivindicação de colocação final.",
    initiativeSlugs: ["carnaboia", "desafio-liga-jovem"],
    archiveIds: [
      "arq-carnaboia-oficinas",
      "arq-carnaboia-planejamento",
      "arq-liga-jovem",
    ],
  },
  {
    number: 5,
    code: "05",
    anchorId: "capitulo-05",
    title: "Experimentar também é construir",
    periodLabel: "2024 · Código aberto e narrativas visuais",
    timelineMark: "Experimentos",
    summary:
      "HUDI Pages, LINO, Vitrine Inspira, Olhares e Guavira Photo transformam inquietação em ferramentas públicas e imagem autoral.",
    narrative: [
      "A frente de tecnologia não nasceu para complicar, e sim para dar endereço e autonomia. Com o HUDI Pages, o LINO e a Vitrine Inspira, o código passou a servir quem cria, empreende ou documenta cultura.",
      "Ao mesmo tempo, Olhares e Guavira Photo abriram espaço para narrativas visuais contadas de dentro do território.",
    ],
    epistemic: "fato-comprovado",
    initiativeSlugs: [
      "hudi-pages",
      "lino",
      "vitrine-inspira",
      "olhares",
      "guavira-photo",
    ],
    archiveIds: [
      "arq-hudi-pages",
      "arq-lino",
      "arq-vitrine-inspira",
      "arq-olhares-ensaio",
      "arq-guavira-photo",
    ],
  },
  {
    number: 6,
    code: "06",
    anchorId: "capitulo-06",
    title: "Novas correntezas",
    periodLabel: "Bonito-MS e Belo Horizonte-MG",
    timelineMark: "Bonito ↔ BH",
    summary:
      "A ponte com Belo Horizonte via Meu Bloquinho e o fortalecimento das frentes de saúde e diversidade na Rede Inspira.",
    narrative: [
      "Expandir para Belo Horizonte-MG não significou deixar Bonito-MS para trás. Pelo contrário: o encontro com o carnaval de rua no Meu Bloquinho somou inventividade urbana à raiz sul-mato-grossense.",
      "Na mesma correnteza, Coletivo Cuida, Respira & Inspira, Rede InspireELAS e Canto dos Pássaros passaram a compor o cuidado e a diversidade do ecossistema — respeitando sua própria história, sem presumir vínculos com ações antigas não comprovadas.",
    ],
    epistemic: "fato-comprovado",
    epistemicNote:
      "Frentes de saúde e diversidade mantidas independentes de iniciativas históricas anteriores como Yoga em Bonito e Mulheres Viajantes.",
    initiativeSlugs: [
      "meu-bloquinho",
      "canto-dos-passaros",
      "coletivo-cuida",
      "respira-e-inspira",
      "rede-inspireelas",
    ],
    archiveIds: [
      "arq-meu-bloquinho",
      "arq-canto-passaros",
      "arq-coletivo-cuida",
      "arq-respira-inspira",
      "arq-inspire-elas",
    ],
  },
  {
    number: 7,
    code: "07",
    anchorId: "capitulo-07",
    title: "Uma história que continua",
    periodLabel: "Presente aberto e sustentação",
    timelineMark: "Agora",
    summary:
      "Lacunas históricas assumidas com honestidade, serviços que sustentam a rede e portas abertas no Arquivo Vivo e no catálogo de projetos.",
    narrative: [
      "Nem toda data foi fechada ainda — registros como Taroré ou o ano exato do ingresso do Sítio Água Santa seguem em apuração aberta no Arquivo Vivo, porque memória honesta vale mais do que mito inventado.",
      "Hoje, soluções digitais e produção cultural ajudam a sustentar o ecossistema enquanto novas mãos chegam para continuar a história.",
    ],
    epistemic: "fato-comprovado",
    initiativeSlugs: [
      "tarore",
      "lino-b2b",
      "presenca-negocios-locais",
      "producao-cultural-eventos",
    ],
    archiveIds: [
      "arq-tarore",
      "arq-lino-b2b",
      "arq-negocios-locais",
      "arq-producao-cultural",
    ],
  },
] as const;
