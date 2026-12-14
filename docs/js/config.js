
export const CONFIG = {
  paths: {
    bgstats: "data/bgstats.json",
    bgg: "data/bgg_metadata.json"
  },

  defaults: {
    view: "jogadores",

    years: ["2026"],
    locations: ["2", "6"],
    players: ["2", "3"],

    playerMode: "OR",
    mechanicMode: "OR",
    categoryMode: "OR",

    includeCompetitive: true,
    includeCoop: true,

    minPlays: 0,
    qualityMode: "all",

    mechanics: [],
    categories: [],
    designers: [],
    games: [],

    minWeight: null,
    maxWeight: null,
    minRating: null,

    minPlayers: null,
    maxPlayers: null
  },

  table: {
    pageLength: 25,
    lengthMenu: [10, 25, 50, 100]
  },

  complexityBands: [
    {
      id: "very_light",
      label: "Muito leve",
      min: 1,
      max: 2
    },
    {
      id: "light",
      label: "Leve",
      min: 2,
      max: 2.5
    },
    {
      id: "medium",
      label: "Média",
      min: 2.5,
      max: 3.5
    },
    {
      id: "heavy",
      label: "Pesada",
      min: 3.5,
      max: 4
    },
    {
      id: "very_heavy",
      label: "Muito pesada",
      min: 4,
      max: 5.01
    }
  ],

  navigation: [
    {id:"awards",label:"Premiações",views:[["fama","Hall da Fama"],["vergonha","Hall da Vergonha"],["qualidade","Qualidade dos Dados"]]},
    {
      id: "general",
      label: "Estatísticas gerais",
      views: [
        ["partidas", "Partidas"],
        ["jogadores", "Jogadores"],
        ["jogos", "Jogos"],
        ["jogo_jogador", "Jogo x Jogador"]
      ]
    },
    {
      id: "characteristics",
      label: "Características dos jogos",
      views: [
        ["mecanicas", "Mecânicas"],
        ["mecanica_jogador", "Mecânicas x Jogador"],
        ["categorias", "Categorias"],
        ["categoria_jogador", "Categorias x Jogador"],
        ["designers", "Designers"]
      ]
    },
    {
      id: "advanced",
      label: "Análises avançadas",
      views: [
        ["complexidade", "Complexidade x Jogador"],
        ["rating", "Rating BGG"],
        ["winrate_ajustado", "Desempenho ajustado"]
      ]
    },
    {
      id: "dashboards",
      label: "Dashboards",
      views: [
        ["perfil", "Perfil do jogador"],
        ["evolucao", "Evolução temporal"]
      ]
    }
  ]
};
