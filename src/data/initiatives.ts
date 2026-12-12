import type { InitiativeRecord } from "@/domain/types";

export const HUDI_PAGES_URL = "https://coletivo-inspira.github.io/hudi-pg/";

/**
 * Inventário central de iniciativas do Coletivo Inspira (23 registros).
 *
 * Ordem de exibição na home: apenas `canto-dos-passaros`, `olhares` e `hudi-pages`
 * possuem `featuredOnHome: true`, exatamente nessa ordem.
 */
export const initiatives: readonly InitiativeRecord[] = [
  {
    slug: "canto-dos-passaros",
    title: "Canto dos Pássaros",
    eyebrow: "Experiência e território",
    kind: "projeto",
    pillar: "Saude",
    showcase: "Saude",
    territory: "Bonito-MS",
    yearLabel: "Em desenvolvimento",
    status: "Em desenvolvimento",
    epistemic: "fato-comprovado",
    featuredOnHome: true,
    summary:
      "Um espaço para valorizar escuta, natureza e pertencimento por meio de encontros com identidade local em Bonito-MS.",
    coverMediaId: "arq-canto-passaros",
    sections: {
      oQueE:
        "Uma iniciativa em construção para aproximar bem-estar, tempo de escuta e vínculo com o território de Bonito-MS.",
      porQueNasceu:
        "Da vontade de criar momentos de respiro fora da correria turística, olhando para a cidade a partir de quem vive nela.",
      comoFunciona:
        "Propõe encontros presenciais em diálogo com a paisagem local, priorizando acolhimento e ritmo próprio.",
      situacaoAtual:
        "Em desenvolvimento junto à frente de saúde e acolhimento do coletivo.",
      proximosPassos: [
        "Consolidar o formato dos primeiros encontros abertos.",
        "Integrar registros visuais e memórias ao Arquivo Vivo.",
      ],
    },
    relatedSlugs: ["coletivo-cuida", "respira-e-inspira", "olhares"],
    chapterNumbers: [6, 7],
  },
  {
    slug: "olhares",
    title: "Olhares",
    eyebrow: "Imagem e memória",
    kind: "projeto",
    pillar: "Cultura",
    showcase: "Arte",
    territory: "Bonito-MS",
    yearLabel: "Em desenvolvimento",
    status: "Em desenvolvimento",
    epistemic: "fato-comprovado",
    featuredOnHome: true,
    summary:
      "Narrativas visuais que registram pessoas, gestos e paisagens a partir de quem vive o território.",
    coverMediaId: "arq-olhares-ensaio",
    sections: {
      oQueE:
        "Projeto de documentação visual e curadoria afetiva focado em retratos, cotidiano e memória de Bonito-MS.",
      porQueNasceu:
        "Para deslocar o olhar exclusivamente turístico e dar visibilidade às histórias de quem constrói a cidade por dentro.",
      comoFunciona:
        "Reúne ensaios, registros comunitários e estudos de mostra cultural em diálogo com o Arquivo Vivo.",
      situacaoAtual:
        "Em desenvolvimento e programação de mostra territorial.",
      proximosPassos: [
        "Organizar nova seleção de imagens autorizadas para exibição.",
        "Conectar a mostra à agenda cultural do hub.",
      ],
    },
    relatedSlugs: ["guavira-photo", "canto-dos-passaros", "festa-inspira"],
    chapterNumbers: [5, 7],
  },
  {
    slug: "hudi-pages",
    title: "HUDI Pages",
    eyebrow: "Smartfolios gratuitos",
    kind: "produto",
    pillar: "Tecnologia",
    showcase: "Portfolios",
    territory: "Digital",
    yearLabel: "2024 – Ativo",
    status: "Ativo",
    epistemic: "fato-comprovado",
    featuredOnHome: true,
    externalHref: HUDI_PAGES_URL,
    stack: "TypeScript",
    summary:
      "Um editor modular para qualquer pessoa criar e publicar gratuitamente seu portfólio no ecossistema Inspira.",
    coverMediaId: "arq-hudi-pages",
    sections: {
      oQueE:
        "Construtor gratuito de smartfólios que transforma trajetórias, serviços e projetos em páginas públicas rápidas e acessíveis.",
      porQueNasceu:
        "Muita gente talentosa na nossa rede não tinha um endereço próprio na web sem depender de plataformas fechadas ou caras.",
      comoFunciona:
        "Cada pessoa organiza seus blocos de conteúdo, visualiza em tempo real e publica em páginas estáticas com suporte a subdomínio no ecossistema.",
      oQueConstruimos: [
        "Editor modular de portfólio publicado no GitHub Pages.",
        "Base de templates abertos mantida pela frente de tecnologia.",
      ],
      situacaoAtual:
        "Produto ativo e aberto para uso gratuito pela comunidade.",
      proximosPassos: [
        "Ampliar a coleção de modelos para artistas, terapeutas e profissionais locais.",
      ],
    },
    relatedSlugs: ["lino", "vitrine-inspira", "presenca-negocios-locais"],
    chapterNumbers: [5, 7],
  },
  {
    slug: "festa-inspira",
    title: "Festa Inspira",
    eyebrow: "Origem e celebração",
    kind: "evento",
    pillar: "Cultura",
    showcase: "Festas",
    territory: "Bonito-MS",
    yearLabel: "2016 · ingresso com ano a confirmar",
    status: "Histórico",
    epistemic: "fato-comprovado",
    epistemicNote:
      "Há registro datado da playlist INSPIRA - BONITO MS (5 de julho de 2016) e ingresso físico de 16/07 às 22h no Sítio Água Santa; o ano exato dessa edição com ingresso ainda está em confirmação.",
    featuredOnHome: false,
    summary:
      "Encontros festivos independentes em Bonito-MS que marcaram o início do movimento antes mesmo da formalização como coletivo.",
    coverMediaId: "arq-festa-ingresso",
    sections: {
      oQueE:
        "Série inicial de festas independentes criadas por amigos em Bonito-MS para reunir música, pista aberta e experimentação visual.",
      porQueNasceu:
        "Da vontade de construir espaços de encontro jovem que não existiam na cidade naquele momento.",
      comoFunciona:
        "Produção colaborativa com som, ambientação, divulgação artesanal e ocupação de espaços como o Sítio Água Santa.",
      comoAconteceu:
        "O acervo preserva a playlist 'INSPIRA - BONITO MS', criada em 5 de julho de 2016, além de um ingresso físico para o dia 16/07 às 22h no Sítio Água Santa — cujo ano exato ainda aguarda confirmação documental.",
      oQueAprendemos: [
        "Celebrar junto também é forma de organizar comunidade e abrir espaço para novas ideias.",
      ],
      situacaoAtual:
        "Marco histórico preservado no Arquivo Vivo enquanto novos registros passam por apuração.",
    },
    relatedSlugs: ["projeto-inspira-2020", "carnaboia", "meu-bloquinho"],
    chapterNumbers: [2],
  },
  {
    slug: "projeto-inspira-2020",
    title: "Projeto INSPIRA 2020",
    eyebrow: "Planejamento e acervo",
    kind: "iniciativa-historica",
    pillar: "Cultura",
    territory: "Bonito-MS",
    yearLabel: "Dezembro de 2019",
    status: "Histórico",
    epistemic: "fato-comprovado",
    epistemicNote:
      "Documentado a partir da pasta digital original datada de dezembro de 2019.",
    featuredOnHome: false,
    summary:
      "Conjunto de ideias, rascunhos e frentes culturais reunidos em uma pasta datada de dezembro de 2019 para o ciclo de 2020.",
    coverMediaId: "arq-projeto-2020-capa",
    sections: {
      oQueE:
        "Registro documental de planejamento cultural organizado em dezembro de 2019 visando ações para o ano seguinte.",
      porQueNasceu:
        "Para transformar encontros esparsos em um calendário contínuo de cultura, trocas e experimentação em Bonito-MS.",
      comoFunciona:
        "Reunia propostas de eventos, referências visuais e esboços de colaboração em pasta compartilhada.",
      comoAconteceu:
        "A pasta datada de dezembro de 2019 sobrevive no acervo como evidência do amadurecimento do grupo antes da pandemia de 2020.",
      situacaoAtual:
        "Marco histórico catalogado para revisão documental no Arquivo Vivo.",
    },
    relatedSlugs: [
      "festa-inspira",
      "cinema-e-sessoes-de-filmes",
      "desapego",
    ],
    chapterNumbers: [3],
  },
  {
    slug: "carnaboia",
    title: "Carnabóia",
    eyebrow: "Festa, oficinas e ecoturismo",
    kind: "evento",
    pillar: "Cultura",
    showcase: "Festas",
    territory: "Bonito-MS",
    yearLabel: "2024 – Sazonal",
    status: "Sazonal",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    summary:
      "Celebração sazonal em Bonito-MS construída com oficinas, bastidores colaborativos e energia de carnaval ligada às águas.",
    coverMediaId: "arq-carnaboia-oficinas",
    sections: {
      oQueE:
        "Experiência cultural e carnavalesca que conecta música, criação coletiva, oficinas e bastidores comunitários na Capital do Ecoturismo.",
      porQueNasceu:
        "Para viver o carnaval em Bonito-MS com identidade própria, participação ativa na preparação e respeito ao território.",
      comoFunciona:
        "Antes do encontro principal, o processo passa por oficinas e bastidores abertos — montagem, arte, adereços e organização compartilhada.",
      oQueConstruimos: [
        "Oficinas preparatórias e mutirões de bastidores registrados no acervo.",
        "Articulação sazonal de música e celebração em Bonito-MS.",
      ],
      situacaoAtual:
        "Acontece de forma sazonal na temporada de carnaval, com registros de oficinas preservados no Arquivo Vivo.",
    },
    relatedSlugs: ["meu-bloquinho", "festa-inspira", "producao-cultural-eventos"],
    chapterNumbers: [4, 6],
  },
  {
    slug: "tarore",
    title: "Taroré",
    eyebrow: "Em apuração histórica",
    kind: "projeto",
    pillar: "Cultura",
    territory: "Bonito-MS",
    yearLabel: "Ano a confirmar",
    status: "A confirmar",
    epistemic: "hipotese-historica",
    epistemicNote:
      "Registro em fase de levantamento. Nome citado na memória do grupo, ainda sem documentação suficiente para confirmar formato ou situação atual.",
    featuredOnHome: false,
    summary:
      "Frente cultural associada ao território de Bonito-MS cujo escopo, formato e situação atual ainda estão em apuração.",
    coverMediaId: "arq-tarore",
    sections: {
      oQueE:
        "Iniciativa citada nos levantamentos internos de memória do coletivo, mantida em registro aberto até que novos documentos sejam reunidos.",
      situacaoAtual:
        "Situação atual não confirmada. A equipe evita publicar detalhes sem lastro documental ou relato direto validado.",
      proximosPassos: [
        "Ouvir participantes envolvidos para confirmar período, formato e acervo correspondente.",
      ],
    },
    relatedSlugs: ["olhares", "passeios-e-experiencias-em-bonito"],
    chapterNumbers: [7],
  },
  {
    slug: "coletivo-cuida",
    title: "Coletivo Cuida",
    eyebrow: "Rede de acolhimento",
    kind: "projeto",
    pillar: "Saude",
    showcase: "Saude",
    territory: "Rede Inspira",
    yearLabel: "2024 – Em desenvolvimento",
    status: "Em desenvolvimento",
    epistemic: "memoria-relatada",
    epistemicNote:
      "Descrito em nível institucional, sem dados pessoais ou clínicos e sem presumir vínculo histórico anterior não documentado.",
    featuredOnHome: false,
    summary:
      "Frente de acolhimento e articulação de cuidado coletivo pensada para fortalecer pessoas e redes de apoio no ecossistema Inspira.",
    coverMediaId: "arq-coletivo-cuida",
    sections: {
      oQueE:
        "Iniciativa voltada à organização de redes de escuta, cuidado e orientação comunitária dentro do pilar Saúde.",
      porQueNasceu:
        "Da percepção de que criar tecnologia e cultura sem cuidar das pessoas que sustentam a rede deixa o trabalho incompleto.",
      comoFunciona:
        "Estrutura conexões e fluxos de acolhimento entre participantes e parceiros, sempre respeitando privacidade e limites éticos.",
      situacaoAtual:
        "Em desenvolvimento contínuo junto ao pilar Saúde e Acolhimento.",
    },
    relatedSlugs: ["respira-e-inspira", "canto-dos-passaros"],
    chapterNumbers: [6],
  },
  {
    slug: "yoga-em-bonito",
    title: "Yoga em Bonito",
    eyebrow: "Prática corporal e território",
    kind: "evento",
    pillar: "Saude",
    territory: "Bonito-MS",
    yearLabel: "Ano a confirmar",
    status: "Histórico",
    epistemic: "memoria-relatada",
    epistemicNote:
      "Registro baseado em memória relatada de encontros em Bonito-MS. Não há evidência de vínculo institucional com o projeto Respira & Inspira.",
    featuredOnHome: false,
    summary:
      "Encontros de prática corporal e respiração ao ar livre realizados em Bonito-MS em momentos anteriores da trajetória do grupo.",
    coverMediaId: "arq-yoga-bonito",
    sections: {
      oQueE:
        "Sessões e encontros abertos de yoga ligados ao convívio em Bonito-MS.",
      comoFunciona:
        "Reuniões presenciais em grupo voltadas à prática corporal, pausa e presença no território.",
      situacaoAtual:
        "Registro histórico em revisão para confirmação de datas e participantes.",
    },
    relatedSlugs: ["canto-dos-passaros"],
    chapterNumbers: [3],
  },
  {
    slug: "mulheres-viajantes",
    title: "Mulheres Viajantes",
    eyebrow: "Escuta e deslocamento",
    kind: "projeto",
    pillar: "Diversidade",
    territory: "Bonito-MS",
    yearLabel: "Ano a confirmar",
    status: "Histórico",
    epistemic: "memoria-relatada",
    epistemicNote:
      "Memória relatada de iniciativa independente em Bonito-MS; não se presume continuidade ou vínculo direto com a Rede InspireELAS.",
    featuredOnHome: false,
    summary:
      "Iniciativa de troca e conexão entre mulheres em trânsito por Bonito-MS, registrada na memória do grupo.",
    coverMediaId: "arq-mulheres-viajantes",
    sections: {
      oQueE:
        "Espaço de conversa e rede de apoio entre mulheres que circulavam, trabalhavam ou visitavam Bonito-MS.",
      comoFunciona:
        "Encontros de troca de experiências sobre cidade, acolhimento e deslocamento seguro.",
      situacaoAtual:
        "Registro histórico em fase de levantamento de datas e materiais.",
    },
    relatedSlugs: ["passeios-e-experiencias-em-bonito"],
    chapterNumbers: [3],
  },
  {
    slug: "cinema-e-sessoes-de-filmes",
    title: "Cinema e sessões de filmes",
    eyebrow: "Exibição independente",
    kind: "evento",
    pillar: "Cultura",
    territory: "Bonito-MS",
    yearLabel: "Ano a confirmar",
    status: "Histórico",
    epistemic: "memoria-relatada",
    epistemicNote:
      "Não há nome oficial confirmado para essas sessões nos registros atuais; o título permanece descritivo por rigor documental.",
    featuredOnHome: false,
    summary:
      "Sessões coletivas de exibição audiovisual em Bonito-MS, registradas sem um nome oficial de mostra ou cineclube confirmado.",
    coverMediaId: "arq-cinema-sessoes",
    sections: {
      oQueE:
        "Encontros dedicados a assistir filmes em grupo e conversar depois da exibição em Bonito-MS.",
      porQueNasceu:
        "Para ampliar o acesso a repertório audiovisual e criar ponto de encontro cultural fora do circuito comercial.",
      comoFunciona:
        "Exibições organizadas de maneira informal com seleção compartilhada entre os presentes.",
      situacaoAtual:
        "Registro histórico sem nome oficial confirmado até o momento.",
    },
    relatedSlugs: ["projeto-inspira-2020", "desapego"],
    chapterNumbers: [3],
  },
  {
    slug: "passeios-e-experiencias-em-bonito",
    title: "Passeios e experiências em Bonito",
    eyebrow: "Convivência territorial",
    kind: "evento",
    pillar: "Cultura",
    territory: "Bonito-MS",
    yearLabel: "Ano a confirmar",
    status: "Histórico",
    epistemic: "memoria-relatada",
    epistemicNote:
      "Refere-se a vivências comunitárias no território de Bonito-MS, sem atribuir roteiros comerciais não documentados.",
    featuredOnHome: false,
    summary:
      "Vivências em grupo pelos rios, estradas e paisagens de Bonito-MS que alimentaram o olhar territorial do coletivo.",
    coverMediaId: "arq-passeios-bonito",
    sections: {
      oQueE:
        "Caminhadas, banhos de rio e percursos compartilhados entre amigos e convidados em Bonito-MS.",
      porQueNasceu:
        "Viver a natureza de forma próxima e cotidiana é parte da origem do grupo no município.",
      situacaoAtual:
        "Memória territorial preservada como base afetiva das ações em Bonito-MS.",
    },
    relatedSlugs: ["festa-inspira", "canto-dos-passaros"],
    chapterNumbers: [1, 3],
  },
  {
    slug: "desafio-liga-jovem",
    title: "Desafio Liga Jovem",
    eyebrow: "Educação e tecnologia",
    kind: "iniciativa-historica",
    pillar: "Tecnologia",
    territory: "Bonito-MS",
    yearLabel: "Agosto de 2024",
    status: "Concluído",
    epistemic: "fato-comprovado",
    epistemicNote:
      "Registro refere-se exclusivamente à participação documentada em agosto de 2024, sem reivindicação de colocação final.",
    featuredOnHome: false,
    summary:
      "Participação ligada ao coletivo no Desafio Liga Jovem em agosto de 2024, exercitando prototipação e impacto social.",
    coverMediaId: "arq-liga-jovem",
    sections: {
      oQueE:
        "Experiência de participação e desenvolvimento de proposta tecnológica comunitária durante o Desafio Liga Jovem.",
      comoAconteceu:
        "Em agosto de 2024, o envolvimento com o desafio ajudou a estruturar ideias e linguagem para ferramentas digitais do coletivo.",
      oQueAprendemos: [
        "Colocar problemas reais no centro antes de escolher a tecnologia acelera entregas com sentido.",
      ],
      situacaoAtual:
        "Participação concluída em agosto de 2024.",
    },
    relatedSlugs: ["hudi-pages", "lino", "vitrine-inspira"],
    chapterNumbers: [4],
  },
  {
    slug: "meu-bloquinho",
    title: "Meu Bloquinho",
    eyebrow: "Carnaval de rua",
    kind: "evento",
    pillar: "Cultura",
    showcase: "Festas",
    territory: "Belo Horizonte-MG",
    yearLabel: "Sazonal · BH",
    status: "Sazonal",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    summary:
      "Identidade, produção e redes criativas que colocam o carnaval de rua em movimento em Belo Horizonte-MG.",
    coverMediaId: "arq-meu-bloquinho",
    sections: {
      oQueE:
        "Frente carnavalesca conectada à cena de rua de Belo Horizonte-MG, unindo estética popular, som e produção colaborativa.",
      porQueNasceu:
        "A expansão de parte do coletivo para Minas Gerais encontrou no carnaval de rua belo-horizontino uma casa natural para celebrar em rede.",
      comoFunciona:
        "Atua na temporada de pré-carnaval e carnaval com identidade visual, articulação cultural e participação coletiva.",
      situacaoAtual:
        "Iniciativa sazonal ativa no calendário de Belo Horizonte-MG.",
    },
    relatedSlugs: ["carnaboia", "producao-cultural-eventos"],
    chapterNumbers: [6],
  },
  {
    slug: "desapego",
    title: "Desapego",
    eyebrow: "Troca e economia circular",
    kind: "evento",
    pillar: "Cultura",
    territory: "Bonito-MS",
    yearLabel: "Ano a confirmar",
    status: "Histórico",
    epistemic: "memoria-relatada",
    featuredOnHome: false,
    summary:
      "Encontros de troca, garimpo e circulação de roupas e objetos em Bonito-MS.",
    coverMediaId: "arq-desapego",
    sections: {
      oQueE:
        "Feira afetiva e comunitária para fazer peças, livros e objetos circularem entre pessoas da cidade.",
      porQueNasceu:
        "Para estimular consumo consciente e transformar o ato de desapegar em encontro cultural.",
      situacaoAtual:
        "Registro histórico em organização no Arquivo Vivo.",
    },
    relatedSlugs: ["projeto-inspira-2020", "cinema-e-sessoes-de-filmes"],
    chapterNumbers: [3],
  },
  {
    slug: "guavira-photo",
    title: "Guavira Photo",
    eyebrow: "Fotografia e cena local",
    kind: "projeto",
    pillar: "Cultura",
    showcase: "Arte",
    territory: "Bonito-MS",
    yearLabel: "2024 – Em desenvolvimento",
    status: "Em desenvolvimento",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    summary:
      "Frente dedicada à fotografia, registro documental e circulação de portfólios visuais com raiz no Mato Grosso do Sul.",
    coverMediaId: "arq-guavira-photo",
    sections: {
      oQueE:
        "Projeto de produção e vitrine fotográfica ligado à identidade visual e à documentação cultural do coletivo.",
      comoFunciona:
        "Reúne ensaios, registros de eventos e experimentação com publicação digital aberta.",
      situacaoAtual:
        "Em desenvolvimento integrado à frente cultural e de tecnologia.",
    },
    relatedSlugs: ["olhares", "hudi-pages"],
    chapterNumbers: [5],
  },
  {
    slug: "respira-e-inspira",
    title: "Respira & Inspira",
    eyebrow: "Respiração e presença",
    kind: "projeto",
    pillar: "Saude",
    territory: "Rede Inspira",
    yearLabel: "2024 – Em desenvolvimento",
    status: "Em desenvolvimento",
    epistemic: "fato-comprovado",
    epistemicNote:
      "Iniciativa atual da frente de saúde do coletivo; sem vínculo histórico presumido com Yoga em Bonito.",
    featuredOnHome: false,
    summary:
      "Práticas guiadas de respiração, pausa e presença construídas como frente de saúde integral do ecossistema Inspira.",
    coverMediaId: "arq-respira-inspira",
    sections: {
      oQueE:
        "Programa em estruturação para encontros de respiração consciente e autocuidado coletivo.",
      comoFunciona:
        "Combina encontros periódicos de baixa barreira com sustentação articulada pelas soluções digitais do coletivo.",
      situacaoAtual:
        "Em desenvolvimento dentro do pilar Saúde e Acolhimento.",
    },
    relatedSlugs: ["coletivo-cuida", "canto-dos-passaros"],
    chapterNumbers: [6],
  },
  {
    slug: "rede-inspireelas",
    title: "Rede InspireELAS",
    eyebrow: "Diversidade e protagonismo",
    kind: "projeto",
    pillar: "Diversidade",
    territory: "Rede Inspira",
    yearLabel: "2024 – Em desenvolvimento",
    status: "Em desenvolvimento",
    epistemic: "fato-comprovado",
    epistemicNote:
      "Frente atual de diversidade do ecossistema Inspira; sem presumir relação histórica com Mulheres Viajantes.",
    featuredOnHome: false,
    summary:
      "Espaço seguro de troca, visibilidade e fortalecimento para mulheres que constroem e participam do ecossistema Inspira.",
    coverMediaId: "arq-inspire-elas",
    sections: {
      oQueE:
        "Rede de articulação voltada à equidade, apoio mútuo e presença de mulheres em tecnologia, cultura e saúde.",
      comoFunciona:
        "Conecta mulheres da rede em encontros de escuta, troca de referências e fortalecimento de projetos próprios.",
      situacaoAtual:
        "Em desenvolvimento no pilar Diversidade e Empoderamento.",
    },
    relatedSlugs: ["coletivo-cuida", "hudi-pages"],
    chapterNumbers: [6],
  },
  {
    slug: "lino",
    title: "LINO",
    eyebrow: "Orquestração e automação",
    kind: "produto",
    pillar: "Tecnologia",
    territory: "Digital",
    yearLabel: "2024 – Ativo",
    status: "Ativo",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    stack: "TypeScript",
    summary:
      "Núcleo de automação e orquestração digital criado para acelerar fluxos de publicação, dados e atendimento no ecossistema.",
    coverMediaId: "arq-lino",
    sections: {
      oQueE:
        "Camada técnica e conjunto de templates abertos que ajudam a colocar sites, integrações e rotinas no ar sem complexidade excessiva.",
      porQueNasceu:
        "Para reduzir trabalho repetitivo e permitir que pequenos negócios e projetos comunitários tenham infraestrutura confiável.",
      comoFunciona:
        "Combina scripts modulares em TypeScript, automações sob medida e publicação direta em ambientes estáticos ou híbridos.",
      situacaoAtual:
        "Produto ativo em evolução contínua na organização GitHub do coletivo.",
    },
    relatedSlugs: ["lino-b2b", "hudi-pages", "vitrine-inspira"],
    chapterNumbers: [5],
  },
  {
    slug: "vitrine-inspira",
    title: "Vitrine Inspira",
    eyebrow: "Hub público e código aberto",
    kind: "produto",
    pillar: "Tecnologia",
    territory: "Digital",
    yearLabel: "2024 – Ativo",
    status: "Ativo",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    stack: "Next.js",
    summary:
      "O portal inspira.dev.br como casa comum das iniciativas, repositórios públicos, história e soluções do coletivo.",
    coverMediaId: "arq-vitrine-inspira",
    sections: {
      oQueE:
        "Hub institucional e catálogo vivo que reúne todas as frentes — tecnologia, cultura, saúde e diversidade — em um endereço único.",
      comoFunciona:
        "Constrói páginas estáticas rápidas em Next.js com dados versionados no repositório e integração direta com a API pública do GitHub.",
      situacaoAtual:
        "Ativo em inspira.dev.br.",
    },
    relatedSlugs: ["hudi-pages", "lino", "desafio-liga-jovem"],
    chapterNumbers: [5, 7],
  },
  {
    slug: "lino-b2b",
    title: "LINO e soluções B2B",
    eyebrow: "Serviço de tecnologia",
    kind: "servico-comercial",
    pillar: "Tecnologia",
    territory: "Digital",
    yearLabel: "Ativo",
    status: "Ativo",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    summary:
      "Automação, presença digital e produtos sob medida para negócios e equipes que precisam ganhar velocidade sem perder autonomia.",
    coverMediaId: "arq-lino-b2b",
    sections: {
      oQueE:
        "Frente de serviços digitais do coletivo para estruturar fluxos, sites e automações com foco prático.",
      comoFunciona:
        "Diagnóstico direto do problema, desenho enxuto da solução e entrega documentada — parte da receita ajuda a sustentar ações sociais do coletivo.",
      situacaoAtual:
        "Disponível para contratação e parcerias via /solucoes/.",
    },
    relatedSlugs: ["lino", "presenca-negocios-locais", "coletivo-cuida"],
    chapterNumbers: [7],
  },
  {
    slug: "presenca-negocios-locais",
    title: "Presença digital para negócios locais",
    eyebrow: "Comércio, pousadas e serviços",
    kind: "servico-comercial",
    pillar: "Tecnologia",
    territory: "Bonito-MS e Belo Horizonte-MG",
    yearLabel: "Ativo",
    status: "Ativo",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    summary:
      "Páginas rápidas, claras e acessíveis feitas para pousadas, comércios, profissionais e projetos independentes de território.",
    coverMediaId: "arq-negocios-locais",
    sections: {
      oQueE:
        "Implementação de sites leves, portfólios e canais de contato direto adaptados à realidade de quem empreende localmente.",
      comoFunciona:
        "Aproveita a base aberta do HUDI Pages e dos templates Inspira para entregar presença online fácil de manter.",
      situacaoAtual:
        "Ativo como oferta comercial de sustentação da rede.",
    },
    relatedSlugs: ["hudi-pages", "lino-b2b", "producao-cultural-eventos"],
    chapterNumbers: [7],
  },
  {
    slug: "producao-cultural-eventos",
    title: "Produção cultural e identidade de eventos",
    eyebrow: "Cultura e experiência",
    kind: "servico-comercial",
    pillar: "Cultura",
    territory: "Bonito-MS e Belo Horizonte-MG",
    yearLabel: "Ativo",
    status: "Ativo",
    epistemic: "fato-comprovado",
    featuredOnHome: false,
    summary:
      "Direção criativa, identidade visual e produção colaborativa para encontros culturais, festivais e experiências com alma local.",
    coverMediaId: "arq-producao-cultural",
    sections: {
      oQueE:
        "Serviço de concepção, identidade e produção de eventos que nasce da bagagem prática em Bonito-MS e Belo Horizonte-MG.",
      comoFunciona:
        "Integra narrativa territorial, peças gráficas, programação e experiência presencial de ponta a ponta.",
      situacaoAtual:
        "Ativo para encomendas, colaborações e editais.",
    },
    relatedSlugs: ["carnaboia", "meu-bloquinho", "lino-b2b"],
    chapterNumbers: [6, 7],
  },
] as const;
