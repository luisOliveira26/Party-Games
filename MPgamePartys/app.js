/* ==========================================================================
   Party & Equipas v3 — Áudio 50%/10s/5-1 EN, Anti-Batota, Tabuleiro & PWA
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'party_equipas_state_v1';
  const HUB_AREA_KEY = 'party_hub_active_area_v1';
  const HISTORY_STORAGE_KEY = 'party_hub_history_v1';
  const NICKNAMES_STORAGE_KEY = 'party_hub_nicknames_v1';
  const MAX_HISTORY_ENTRIES = 100;

  let currentHubArea = 'hub'; // 'hub' | 'party' | 'escala' | 'avalon' | 'impostor' | 'duelos' | 'cadeia5s'
  let escalaController = null;
  let avalonController = null;
  let impostorController = null;
  let duelosController = null;
  let cadeia5sController = null;

  const CATEGORY_ORDER = ['verde', 'amarelo', 'azul', 'rosa', 'roxo'];
  const PARTY_DECK_FILES = {
    verde: [
      { theme: 'animais', file: 'animais.json' },
      { theme: 'comida', file: 'comida.json' },
      { theme: 'cultura_geral', file: 'cultura_geral.json' },
      { theme: 'desporto', file: 'desporto_desenho.json' },
      { theme: 'dia_a_dia', file: 'dia_a_dia.json' },
      { theme: 'bonus_facil', file: 'bonus_facil_desenho.json' },
      { theme: 'bonus_dificil', file: 'bonus_dificil_desenho.json' },
      { theme: 'verbos_acoes', file: 'verbos_acoes.json' }
    ],
    amarelo: [
      { theme: 'animais', file: 'animais.json' },
      { theme: 'comida', file: 'comida.json' },
      { theme: 'cultura_geral', file: 'cultura_geral.json' },
      { theme: 'desporto', file: 'desporto.json' },
      { theme: 'dia_a_dia', file: 'dia_a_dia.json' },
      { theme: 'bonus_facil', file: 'bonus_facil_mimica.json' },
      { theme: 'bonus_dificil', file: 'bonus_dificil_mimica.json' },
      { theme: 'verbos_acoes', file: 'verbos_acoes.json' }
    ],
    azul: [
      { theme: 'animais', file: 'animais.json' },
      { theme: 'comida', file: 'comida.json' },
      { theme: 'cultura_geral', file: 'cultura_geral.json' },
      { theme: 'desporto', file: 'desporto.json' },
      { theme: 'dia_a_dia', file: 'dia_a_dia.json' },
      { theme: 'bonus_facil', file: 'bonus_facil_perguntas.json' },
      { theme: 'bonus_dificil', file: 'bonus_dificil_perguntas.json' },
      { theme: 'verbos_acoes', file: 'verbos_acoes.json' }
    ],
    rosa: [
      { theme: 'animais', file: 'animais.json' },
      { theme: 'comida', file: 'comida.json' },
      { theme: 'cultura_geral', file: 'cultura_geral.json' },
      { theme: 'desporto', file: 'desporto.json' },
      { theme: 'dia_a_dia', file: 'dia_a_dia.json' },
      { theme: 'bonus_facil', file: 'bonus_facil_palavras_proibidas.json' },
      { theme: 'bonus_dificil', file: 'bonus_dificil_palavras_proibidas.json' },
      { theme: 'verbos_acoes', file: 'verbos_acoes.json' }
    ],
    roxo: [
      { theme: 'animais', file: 'animais.json' },
      { theme: 'comida', file: 'comida.json' },
      { theme: 'cultura_geral', file: 'cultura_geral.json' },
      { theme: 'dia_a_dia', file: 'dia_a_dia.json' },
      { theme: 'pessoas', file: 'pessoas.json' },
      { theme: 'bonus_facil', file: 'bonus_facil_quem_sou_eu.json' },
      { theme: 'bonus_dificil', file: 'bonus_dificil_quem_sou_eu.json' },
      { theme: 'verbos_acoes', file: 'verbos_acoes.json' }
    ]
  };

  const CATEGORIES = {
    verde: {
      id: 'verde',
      name: 'Desenho',
      shortName: 'Desenho',
      colorName: 'Verde',
      color: '#16a34a',
      icon: '🎨',
      dir: './data/party/verde',
      rule: 'Desenha a palavra ou personagem da carta no papel, sem escrever letras nem números. A equipa tem de adivinhar.'
    },
    amarelo: {
      id: 'amarelo',
      name: 'Mímica',
      shortName: 'Mímica',
      colorName: 'Amarelo',
      color: '#eab308',
      icon: '🎭',
      dir: './data/party/amarelo',
      rule: 'Representa a palavra através de gestos e movimentos, sem falar nem fazer sons. A equipa tem de adivinhar.'
    },
    azul: {
      id: 'azul',
      name: 'Perguntas e Respostas',
      shortName: 'Perguntas',
      colorName: 'Azul',
      color: '#2563eb',
      icon: '🧠',
      dir: './data/party/azul',
      rule: 'Um jogador lê a pergunta da carta e a equipa tem de descobrir a resposta correta.'
    },
    rosa: {
      id: 'rosa',
      name: 'Palavras Proibidas',
      shortName: 'Proibidas',
      colorName: 'Rosa',
      color: '#ec4899',
      icon: '🚫',
      dir: './data/party/rosa',
      rule: 'Descreve a palavra da carta sem utilizar nenhuma das palavras proibidas indicadas. A equipa tem de adivinhar.'
    },
    roxo: {
      id: 'roxo',
      name: 'Quem Sou Eu?',
      shortName: 'Quem Sou Eu?',
      colorName: 'Roxo',
      color: '#9333ea',
      icon: '❓',
      dir: './data/party/roxo',
      rule: 'Apenas um jogador vê a palavra ou personagem em segredo. Os restantes colegas da equipa fazem perguntas para tentar adivinhar — o jogador só pode responder «SIM» ou «NÃO».'
    }
  };

  const DICE_MAP = {
    1: 'verde',
    2: 'amarelo',
    3: 'azul',
    4: 'rosa',
    5: 'roxo',
    6: 'livre'
  };

  const COUNTDOWN_WORDS_EN = {
    5: 'Five',
    4: 'Four',
    3: 'Three',
    2: 'Two',
    1: 'One'
  };

  // Mapa Assimétrico em Grafo SVG (22 casas)
  //  • Anel principal irregular (0..12, sentido horário) — fechado: 12 -> 0
  //  • Circuito Panorâmico (13..17): sai na bifurcação 6 e volta a ligar ao anel na casa 9
  //  • Rotunda (18..21): sai na bifurcação 10 e regressa à própria casa 10 (laço fechado)
  // Regra: o índice no array === id (BOARD_GRAPH[id]).
  const BOARD_GRAPH = [
    // Anel principal
    { id: 0,  x: 78,  y: 318, cat: 'verde',   special: false, start: true, next: [1],  branchType: 'main' },
    { id: 1,  x: 42,  y: 258, cat: 'amarelo', special: false, next: [2],      branchType: 'main' },
    { id: 2,  x: 54,  y: 192, cat: 'azul',    special: false, next: [3],      branchType: 'main' },
    { id: 3,  x: 40,  y: 128, cat: 'rosa',    special: false, next: [4],      branchType: 'main' },
    { id: 4,  x: 80,  y: 70,  cat: 'roxo',    special: true,  next: [5],      branchType: 'main' },
    { id: 5,  x: 140, y: 46,  cat: 'verde',   special: false, next: [6],      branchType: 'main' },
    { id: 6,  x: 202, y: 62,  cat: 'amarelo', special: false, next: [7, 13],  forkLabels: ['Direto', 'Panorâmico'], branchType: 'main' },
    { id: 7,  x: 240, y: 114, cat: 'azul',    special: false, next: [8],      branchType: 'main' },
    { id: 8,  x: 256, y: 174, cat: 'rosa',    special: false, next: [9],      branchType: 'main' },
    { id: 9,  x: 244, y: 234, cat: 'roxo',    special: false, next: [10],     branchType: 'main' },
    { id: 10, x: 262, y: 298, cat: 'verde',   special: false, next: [11, 18], forkLabels: ['Seguir', 'Rotunda'], branchType: 'main' },
    { id: 11, x: 206, y: 340, cat: 'amarelo', special: false, next: [12],     branchType: 'main' },
    { id: 12, x: 144, y: 352, cat: 'azul',    special: true,  next: [0],      branchType: 'main' },
    // Circuito Panorâmico (6 -> 13 -> 14 -> 15 -> 16 -> 17 -> 9)
    { id: 13, x: 264, y: 44,  cat: 'rosa',    special: false, next: [14],     branchType: 'loopA' },
    { id: 14, x: 324, y: 70,  cat: 'roxo',    special: true,  next: [15],     branchType: 'loopA' },
    { id: 15, x: 356, y: 128, cat: 'verde',   special: false, next: [16],     branchType: 'loopA' },
    { id: 16, x: 344, y: 190, cat: 'azul',    special: false, next: [17],     branchType: 'loopA' },
    { id: 17, x: 302, y: 236, cat: 'amarelo', special: true,  next: [9],      branchType: 'loopA' },
    // Rotunda (10 -> 18 -> 19 -> 20 -> 21 -> 10)
    { id: 18, x: 326, y: 286, cat: 'roxo',    special: false, next: [19],     branchType: 'loopB' },
    { id: 19, x: 378, y: 322, cat: 'rosa',    special: true,  next: [20],     branchType: 'loopB' },
    { id: 20, x: 348, y: 368, cat: 'azul',    special: false, next: [21],     branchType: 'loopB' },
    { id: 21, x: 286, y: 360, cat: 'amarelo', special: false, next: [10],     branchType: 'loopB' }
  ];

  // Fase Final (medalhão) e Partida — posições fixas sem sobreposição com casas/estradas
  const BOARD_HUB = { x: 150, y: 206, r: 53 };
  const BOARD_VIEW = { w: 420, h: 400 };

  // Validação defensiva do grafo (sem auto-laços, ids válidos)
  BOARD_GRAPH.forEach((node, idx) => {
    if (node.id !== idx) console.warn('[Mapa] id fora de ordem', node.id, idx);
    node.next = node.next.filter((n) => n !== node.id && BOARD_GRAPH[n]);
    if (node.next.length === 0) node.next = [(idx + 1) % BOARD_GRAPH.length];
  });

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const TEAM_COLOR_PALETTE = [
    '#6366f1',
    '#10b981',
    '#f97316',
    '#ec4899',
    '#06b6d4',
    '#eab308',
    '#8b5cf6',
    '#ef4444'
  ];

  const THEME_CATALOG = {
    animais: { icon: '🐾', label: 'Animais' },
    comida: { icon: '🍕', label: 'Comida' },
    cultura_geral: { icon: '🌍', label: 'Cultura Geral' },
    desporto: { icon: '⚽', label: 'Desporto' },
    dia_a_dia: { icon: '🏠', label: 'Dia a Dia' },
    pessoas: { icon: '🧑', label: 'Pessoas' },
    verbos_acoes: { icon: '🏃', label: 'Verbos / Ações' },
    bonus_facil: { icon: '⭐', label: 'Bónus Fácil' },
    bonus_dificil: { icon: '🔥', label: 'Bónus Difícil' },
    memes: { icon: '😂', label: 'Memes & Internet' },
    cultura_pop: { icon: '🎬', label: 'Cultura Pop' },
    cultura: { icon: '🎬', label: 'Cultura' },
    quotidiano: { icon: '🏠', label: 'Quotidiano' },
    imperdoavel: { icon: '🔥', label: 'Imperdoável & Dilemas' },
    festas: { icon: '🎉', label: 'Festas & Saídas' },
    portugal: { icon: '🇵🇹', label: 'Portugal' },
    natureza: { icon: '🌿', label: 'Natureza' },
    familia: { icon: '👨‍👩‍👧‍👦', label: 'Família' },
    amigos_20: { icon: '🍻', label: 'Amigos 20+' }
  };

  function formatThemeMeta(themeKey) {
    if (THEME_CATALOG[themeKey]) return THEME_CATALOG[themeKey];
    const pretty = String(themeKey || 'geral')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return { icon: '🏷️', label: pretty };
  }

  /* ------------------------------------------------------------------------
     Estado em Memória
     ------------------------------------------------------------------------ */
  const decks = {
    verde: [],
    amarelo: [],
    azul: [],
    rosa: [],
    roxo: []
  };

  let availablePartyThemes = [];
  let decksLoaded = false;
  let state = createDefaultState();
  let gameHistory = [];
  let historyFilter = 'all';
  let nicknames = [];
  let statsGameFilter = 'all';
  let quickNicknameCallback = null;

  const timer = {
    duration: 30,
    remainingMs: 30000,
    running: false,
    endTime: 0,
    intervalId: null,
    expired: false,
    cues: {
      half: false,
      ten: false,
      countdown: []
    },
    lastCueText: '',
    lastCueKey: '',
    lastCountdownMode: ''
  };

  let isRollingDice = false;
  let freeChoiceActive = false;
  let highlightedTileIndex = null;
  let deferredInstallPrompt = null;
  let audioCtx = null;
  let confettiAnimId = null;
  let hasUserInteracted = false;

  const peekState = {
    dragging: false,
    pointerId: null,
    startY: 0,
    maxLift: 220,
    didRevealThisDrag: false,
    keyboardOpen: false
  };

  /* ------------------------------------------------------------------------
     Referências DOM
     ------------------------------------------------------------------------ */
  const $ = (id) => document.getElementById(id);

  const dom = {
    metaThemeColor: $('meta-theme-color'),
    btnGoHub: $('btn-go-hub'),
    topbarTitle: $('topbar-title'),
    offlineIndicator: $('offline-indicator'),
    btnInstallApp: $('btn-install-app'),
    btnOpenStats: $('btn-open-stats'),
    btnOpenHistory: $('btn-open-history'),
    historyCountBadge: $('history-count-badge'),
    btnThemeToggle: $('btn-theme-toggle'),
    themeToggleIcon: $('theme-toggle-icon'),
    btnOpenRules: $('btn-open-rules'),
    toastContainer: $('toast-container'),

    // Hub
    screenHub: $('screen-hub'),
    screenStats: $('screen-stats'),
    hubBadgePartyActive: $('hub-badge-party-active'),
    hubBadgeEscalaActive: $('hub-badge-escala-active'),
    hubBadgeAvalonActive: $('hub-badge-avalon-active'),
    hubBadgeImpostorActive: $('hub-badge-impostor-active'),
    hubBadgeDuelosActive: $('hub-badge-duelos-active'),
    hubBadgeCadeia5sActive: $('hub-badge-cadeia5s-active'),
    btnHubOpenParty: $('btn-hub-open-party'),
    btnHubOpenEscala: $('btn-hub-open-escala'),
    btnHubOpenAvalon: $('btn-hub-open-avalon'),
    btnHubOpenImpostor: $('btn-hub-open-impostor'),
    btnHubOpenDuelos: $('btn-hub-open-duelos'),
    btnHubOpenCadeia5s: $('btn-hub-open-cadeia5s'),
    hubHistoryCount: $('hub-history-count'),
    hubNicknamesCount: $('hub-nicknames-count'),
    hubHistorySubtitle: $('hub-history-subtitle'),
    btnHubOpenStats: $('btn-hub-open-stats'),
    btnHubOpenHistory: $('btn-hub-open-history'),
    hubIosInstallHint: $('hub-ios-install-hint'),

    // Stats & Nicknames
    statsNicknamesBadge: $('stats-nicknames-badge'),
    formAddNickname: $('form-add-nickname'),
    inputNewNickname: $('input-new-nickname'),
    nicknameFormError: $('nickname-form-error'),
    nicknamesChipsList: $('nicknames-chips-list'),
    btnStatsOpenHistory: $('btn-stats-open-history'),
    statsGameFilterPills: $('stats-game-filter-pills'),
    statsEmptyState: $('stats-empty-state'),
    statsLeaderboard: $('stats-leaderboard'),
    modalConfirmHub: $('modal-confirm-hub'),
    btnConfirmHubStay: $('btn-confirm-hub-stay'),
    btnConfirmHubLeave: $('btn-confirm-hub-leave'),

    // Screens (Party + Escala + Avalon + Impostor refs for Hub visibility control)
    screenSetup: $('screen-setup'),
    screenGame: $('screen-game'),
    screenVictory: $('screen-victory'),
    screenEscalaSetup: $('screen-escala-setup'),
    screenEscalaGame: $('screen-escala-game'),
    screenEscalaVictory: $('screen-escala-victory'),
    screenAvalonSetup: $('screen-avalon-setup'),
    screenAvalonGame: $('screen-avalon-game'),
    screenAvalonVictory: $('screen-avalon-victory'),
    screenImpostorSetup: $('screen-impostor-setup'),
    screenImpostorGame: $('screen-impostor-game'),
    screenDuelosSetup: $('screen-duelos-setup'),
    screenDuelosGame: $('screen-duelos-game'),
    screenCadeia5sSetup: $('screen-cadeia5s-setup'),
    screenCadeia5sGame: $('screen-cadeia5s-game'),
    btnPartyVictoryHub: $('btn-party-victory-hub'),

    // Setup
    resumeBanner: $('resume-banner'),
    resumeTitle: $('resume-title'),
    resumeSubtitle: $('resume-subtitle'),
    btnResumeGame: $('btn-resume-game'),
    btnDiscardGame: $('btn-discard-game'),

    btnTeamsMinus: $('btn-teams-minus'),
    btnTeamsPlus: $('btn-teams-plus'),
    teamsCountDisplay: $('teams-count-display'),
    teamsList: $('teams-list'),

    btnPlayersMinus: $('btn-players-minus'),
    btnPlayersPlus: $('btn-players-plus'),
    playersCountDisplay: $('players-count-display'),
    btnDistAuto: $('btn-dist-auto'),
    btnDistManual: $('btn-dist-manual'),
    btnShufflePlayers: $('btn-shuffle-players'),
    teamBalanceSummary: $('team-balance-summary'),
    playersList: $('players-list'),
    setupValidationError: $('setup-validation-error'),

    setupRulesCard: $('setup-rules-card'),
    setupOptionsLockBanner: $('setup-options-lock-banner'),
    boardModeOptionRow: $('board-mode-option-row'),
    toggleBoardMode: $('toggle-board-mode'),
    partyThemesSummary: $('party-themes-summary'),
    btnPartyThemesAll: $('btn-party-themes-all'),
    partyThemeChips: $('party-theme-chips'),
    partyTargetSummary: $('party-target-summary'),
    setupCategoryTargetOptions: $('setup-category-target-options'),
    setupTimerOptions: $('setup-timer-options'),
    toggleTimerAutostart: $('toggle-timer-autostart'),
    toggleSpeechCountdown: $('toggle-speech-countdown'),
    toggleReferee: $('toggle-referee'),
    refereeNameWrap: $('referee-name-wrap'),
    inputRefereeName: $('input-referee-name'),
    toggleAllowSwapCard: $('toggle-allow-swap-card'),
    toggleAllowUndoCard: $('toggle-allow-undo-card'),
    toggleAllowResetTimer: $('toggle-allow-reset-timer'),
    btnStartGame: $('btn-start-game'),
    iosInstallHint: $('ios-install-hint'),

    // Game: Turn & Scoreboard
    turnBanner: $('turn-banner'),
    turnTeamDot: $('turn-team-dot'),
    turnTeamName: $('turn-team-name'),
    turnFinalBadge: $('turn-final-badge'),
    turnDiscsCount: $('turn-discs-count'),
    turnPlayerRole: $('turn-player-role'),
    turnPlayerName: $('turn-player-name'),
    refereeActiveBar: $('referee-active-bar'),
    refereeActiveName: $('referee-active-name'),
    scoreboardGoalLabel: $('scoreboard-goal-label'),
    scoreboardList: $('scoreboard-list'),

    // Game: Phase Choose & SVG Graph Board
    phaseChoose: $('phase-choose'),
    finalChallengeNotice: $('final-challenge-notice'),
    finalNoticeText: $('final-notice-text'),
    boardSection: $('board-section'),
    boardStatusCaption: $('board-status-caption'),
    boardGraphSvg: $('board-graph-svg'),
    boardBgLayer: $('board-bg-layer'),
    boardEdgesLayer: $('board-edges-layer'),
    boardCenterLayer: $('board-center-layer'),
    boardNodesLayer: $('board-nodes-layer'),
    boardPawnsSvgLayer: $('board-pawns-svg-layer'),
    boardForkPanel: $('board-fork-panel'),
    boardForkStepsLabel: $('board-fork-steps-label'),
    btnForkChoiceA: $('btn-fork-choice-a'),
    btnForkChoiceB: $('btn-fork-choice-b'),
    boardPawnsLegend: $('board-pawns-legend'),

    diceSection: $('dice-section'),
    digitalDie: $('digital-die'),
    diceResultText: $('dice-result-text'),
    diceLegend: $('dice-legend'),
    btnRollDice: $('btn-roll-dice'),

    manualCategoryCard: $('manual-category-card'),
    manualCategoryTitle: $('manual-category-title'),
    manualCategorySubtitle: $('manual-category-subtitle'),
    categoryButtons: $('category-buttons'),

    // Game: Phase Card
    phaseCard: $('phase-card'),
    activeCard: $('active-card'),
    cardCatIcon: $('card-cat-icon'),
    cardCatName: $('card-cat-name'),
    cardSourceBadge: $('card-source-badge'),
    cardDeckCounter: $('card-deck-counter'),
    btnCancelCard: $('btn-cancel-card'),
    cardFinalBanner: $('card-final-banner'),
    cardRuleBox: $('card-rule-box'),
    cardPeekViewport: $('card-peek-viewport'),
    cardContent: $('card-content'),
    cardPeekCurtain: $('card-peek-curtain'),
    curtainViewerName: $('curtain-viewer-name'),
    curtainViewerSub: $('curtain-viewer-sub'),
    azulAnswerControl: $('azul-answer-control'),
    btnToggleAzulAnswer: $('btn-toggle-azul-answer'),
    cardMetaActions: $('card-meta-actions'),
    btnDrawAnother: $('btn-draw-another'),

    // Timer
    timerCard: $('timer-card'),
    timerDisplay: $('timer-display'),
    timerStatusText: $('timer-status-text'),
    timerCueBadge: $('timer-cue-badge'),
    timerDurationBadge: $('timer-duration-badge'),
    timerProgressBar: $('timer-progress-bar'),
    timerExpiredAlert: $('timer-expired-alert'),
    timerControls: $('timer-controls'),
    btnTimerToggle: $('btn-timer-toggle'),
    btnTimerReset: $('btn-timer-reset'),

    // Round actions
    roundActionsPrimary: $('round-actions-primary'),
    btnRoundHit: $('btn-round-hit'),
    btnRoundMiss: $('btn-round-miss'),

    // Victory
    confettiCanvas: $('confetti-canvas'),
    victoryTeamName: $('victory-team-name'),
    victoryPlayersList: $('victory-players-list'),
    victoryScoreboard: $('victory-scoreboard'),
    btnPlayAgainSame: $('btn-play-again-same'),
    btnNewGameSetup: $('btn-new-game-setup'),

    // Modals
    modalRules: $('modal-rules'),
    modalInstall: $('modal-install'),
    modalHistory: $('modal-history'),
    modalQuickNickname: $('modal-quick-nickname'),
    formQuickNickname: $('form-quick-nickname'),
    inputQuickNickname: $('input-quick-nickname'),
    quickNicknameError: $('quick-nickname-error'),
    historyFilterPills: $('history-filter-pills'),
    historySummaryText: $('history-summary-text'),
    btnHistoryClearAll: $('btn-history-clear-all'),
    historyClearConfirm: $('history-clear-confirm'),
    btnHistoryConfirmClear: $('btn-history-confirm-clear'),
    btnHistoryCancelClear: $('btn-history-cancel-clear'),
    historyEmptyState: $('history-empty-state'),
    historyList: $('history-list'),
    modalThemeOptions: $('modal-theme-options'),
    toggleSound: $('toggle-sound'),
    toggleVibration: $('toggle-vibration'),
    modalRulesPartySection: $('modal-rules-party-section'),
    modalRulesEscalaSection: $('modal-rules-escala-section'),
    modalRulesAvalonSection: $('modal-rules-avalon-section'),
    modalRulesImpostorSection: $('modal-rules-impostor-section'),
    modalRulesDuelosSection: $('modal-rules-duelos-section'),
    modalRulesCadeia5sSection: $('modal-rules-cadeia5s-section'),
    modalLockedRulesSummary: $('modal-locked-rules-summary'),
    modalLockedRulesList: $('modal-locked-rules-list'),
    modalGameControls: $('modal-game-controls'),
    btnModalEditSetup: $('btn-modal-edit-setup'),
    btnModalNewGame: $('btn-modal-new-game')
  };

  /* ------------------------------------------------------------------------
     Estado Padrão & Persistência
     ------------------------------------------------------------------------ */
  function createDefaultState() {
    return {
      setup: {
        teamCount: 2,
        teams: [
          { name: 'Equipa 1', color: TEAM_COLOR_PALETTE[0] },
          { name: 'Equipa 2', color: TEAM_COLOR_PALETTE[1] }
        ],
        playerCount: 4,
        players: [
          { name: '', teamIndex: 0 },
          { name: '', teamIndex: 1 },
          { name: '', teamIndex: 0 },
          { name: '', teamIndex: 1 }
        ],
        distributionMode: 'auto',
        boardMode: false,
        selectedThemes: ['all'],
        targetPerCategory: 1,
        timerDuration: 30,
        timerAutoStart: false,
        speechCountdown: true,
        refereeMode: false,
        refereeName: '',
        allowSwapCard: false,
        allowUndoCard: false,
        allowResetTimer: false
      },
      prefs: {
        theme: null,
        sound: true,
        vibration: true
      },
      deckQueues: {
        verde: [],
        amarelo: [],
        azul: [],
        rosa: [],
        roxo: []
      },
      lastDrawnIds: {
        verde: null,
        amarelo: null,
        azul: null,
        rosa: null,
        roxo: null
      },
      game: null,
      view: 'setup'
    };
  }

  function snapshotRulesFromSetup(s) {
    const themes = Array.isArray(s.selectedThemes) && s.selectedThemes.length > 0
      ? [...s.selectedThemes]
      : ['all'];
    return {
      boardMode: Boolean(s.boardMode),
      selectedThemes: themes,
      targetPerCategory: clamp(Number(s.targetPerCategory) || 1, 1, 5),
      timerDuration: clamp(Number(s.timerDuration) || 30, 10, 180),
      timerAutoStart: Boolean(s.timerAutoStart),
      speechCountdown: s.speechCountdown !== false,
      refereeMode: Boolean(s.refereeMode),
      refereeName: (s.refereeName || '').trim(),
      allowSwapCard: Boolean(s.allowSwapCard),
      allowUndoCard: Boolean(s.allowUndoCard),
      allowResetTimer: Boolean(s.allowResetTimer)
    };
  }

  function getActiveRules() {
    if (state.game && state.game.rules) {
      return state.game.rules;
    }
    return snapshotRulesFromSetup(state.setup);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      const def = createDefaultState();
      state = {
        ...def,
        ...parsed,
        setup: { ...def.setup, ...(parsed.setup || {}) },
        prefs: { ...def.prefs, ...(parsed.prefs || {}) },
        deckQueues: { ...def.deckQueues, ...(parsed.deckQueues || {}) },
        lastDrawnIds: { ...def.lastDrawnIds, ...(parsed.lastDrawnIds || {}) }
      };

      // Compatibilidade v1/v2 -> v3
      state.setup.teamCount = clamp(Number(state.setup.teamCount) || 2, 2, 6);
      state.setup.playerCount = clamp(Number(state.setup.playerCount) || state.setup.teamCount, state.setup.teamCount, 30);
      state.setup.boardMode = Boolean(state.setup.boardMode);
      if (!Array.isArray(state.setup.selectedThemes) || state.setup.selectedThemes.length === 0) {
        state.setup.selectedThemes = ['all'];
      }
      state.setup.targetPerCategory = clamp(Number(state.setup.targetPerCategory) || 1, 1, 5);
      state.setup.timerDuration = Number(state.setup.timerDuration) || 30;
      state.setup.timerAutoStart = Boolean(state.setup.timerAutoStart);
      state.setup.speechCountdown = state.setup.speechCountdown !== false;
      state.setup.allowSwapCard = Boolean(state.setup.allowSwapCard);
      state.setup.allowUndoCard = Boolean(state.setup.allowUndoCard);
      state.setup.allowResetTimer = Boolean(state.setup.allowResetTimer);

      if (state.game && Array.isArray(state.game.teams)) {
        if (!state.game.rules) {
          state.game.rules = snapshotRulesFromSetup({
            ...state.setup,
            boardMode: Boolean(state.game.boardMode)
          });
        }
        state.game.boardMode = Boolean(state.game.rules.boardMode);
        state.game.teams.forEach((team) => {
          if (typeof team.position !== 'number' || Number.isNaN(team.position)) {
            team.position = 0;
          } else {
            team.position = ((team.position % BOARD_GRAPH.length) + BOARD_GRAPH.length) % BOARD_GRAPH.length;
          }
          // Migra discos booleanos antigos (true/false) para contagem numérica (1/0)
          if (team.discs) {
            CATEGORY_ORDER.forEach((catId) => {
              const v = team.discs[catId];
              if (v === true) team.discs[catId] = 1;
              else if (v === false || v == null) team.discs[catId] = 0;
              else team.discs[catId] = Math.max(0, Number(v) || 0);
            });
          }
        });
      }

      syncSetupArrays();
    } catch (err) {
      console.warn('Não foi possível restaurar o estado guardado:', err);
      state = createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Falha ao guardar no localStorage:', err);
    }
  }

  function isGameInProgress() {
    return Boolean(state.game && state.game.active && state.game.phase !== 'victory');
  }

  /* ------------------------------------------------------------------------
     Tema Claro / Escuro
     ------------------------------------------------------------------------ */
  function getEffectiveTheme() {
    if (state.prefs.theme === 'light' || state.prefs.theme === 'dark') {
      return state.prefs.theme;
    }
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    return prefersLight ? 'light' : 'dark';
  }

  function applyTheme() {
    const theme = getEffectiveTheme();
    document.documentElement.setAttribute('data-theme', theme);
    if (dom.metaThemeColor) {
      dom.metaThemeColor.setAttribute('content', theme === 'light' ? '#f4f6fb' : '#090d1a');
    }
    dom.themeToggleIcon.innerHTML = theme === 'dark'
      ? '<svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
      : '<svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    dom.btnThemeToggle.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'
    );
    dom.btnThemeToggle.title = theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro';
    syncPillGroup(dom.modalThemeOptions, 'theme', theme);
  }

  function setTheme(theme) {
    if (theme !== 'light' && theme !== 'dark') return;
    state.prefs.theme = theme;
    saveState();
    applyTheme();
  }

  function toggleTheme() {
    const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
  }

  /* ------------------------------------------------------------------------
     Carregamento dos Ficheiros JSON das Categorias (/data/party/<cor>/<tema>.json)
     ------------------------------------------------------------------------ */
  function normalizeCategoryDeck(rawData, defaultTheme = 'geral') {
    const cards = [];
    if (Array.isArray(rawData)) {
      rawData.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          cards.push({
            ...item,
            tema: item.tema || defaultTheme,
            _key: `${defaultTheme}:${idx}`
          });
        }
      });
      return cards;
    }

    if (rawData && typeof rawData === 'object') {
      Object.entries(rawData).forEach(([themeKey, list]) => {
        if (!Array.isArray(list)) return;
        list.forEach((item, idx) => {
          if (item && typeof item === 'object') {
            cards.push({
              ...item,
              tema: item.tema || themeKey,
              _key: `${defaultTheme}:${themeKey}:${idx}`
            });
          }
        });
      });
    }
    return cards;
  }

  function getFilteredCardsForCategory(catId, themesOverride = null) {
    const allCards = decks[catId] || [];
    const activeThemes = themesOverride || getActiveRules().selectedThemes || ['all'];
    if (!Array.isArray(activeThemes) || activeThemes.length === 0 || activeThemes.includes('all')) {
      return allCards;
    }
    const allowed = new Set(activeThemes);
    const filtered = allCards.filter((c) => allowed.has(c.tema));
    return filtered.length > 0 ? filtered : allCards;
  }

  async function loadAllDecks() {
    const entries = await Promise.all(
      CATEGORY_ORDER.map(async (catId) => {
        const files = PARTY_DECK_FILES[catId] || [];
        const themeDecks = await Promise.all(
          files.map(async ({ theme: themeKey, file }) => {
            const fileUrl = `${CATEGORIES[catId].dir}/${file}`;
            const res = await fetch(fileUrl, { cache: 'no-cache' });
            if (!res.ok) {
              throw new Error(`Erro HTTP ${res.status} ao carregar ${fileUrl}`);
            }
            const raw = await res.json();
            const normalized = normalizeCategoryDeck(raw, themeKey);
            if (normalized.length === 0) {
              throw new Error(`Baralho vazio em ${fileUrl}`);
            }
            return normalized;
          })
        );
        return [catId, themeDecks.flat()];
      })
    );

    const themeSet = new Set();
    entries.forEach(([catId, cards]) => {
      decks[catId] = cards;
      cards.forEach((c) => {
        if (c.tema) themeSet.add(c.tema);
      });
    });

    availablePartyThemes = Array.from(themeSet);

    if (Array.isArray(state.setup.selectedThemes) && !state.setup.selectedThemes.includes('all')) {
      const validSelected = state.setup.selectedThemes.filter((t) => themeSet.has(t));
      state.setup.selectedThemes = validSelected.length > 0 ? validSelected : ['all'];
    }

    CATEGORY_ORDER.forEach((catId) => {
      reconcileDeckQueue(catId);
    });

    decksLoaded = true;
    saveState();
    renderPartyThemePicker(isGameInProgress());
  }

  function reconcileDeckQueue(catId) {
    const pool = getFilteredCardsForCategory(catId);
    const validKeys = new Set(pool.map((c) => c._key));
    let queue = Array.isArray(state.deckQueues[catId])
      ? state.deckQueues[catId].filter((key) => validKeys.has(key))
      : [];

    if (queue.length === 0) {
      queue = shuffleArray([...validKeys]);
    }
    state.deckQueues[catId] = queue;
  }

  function drawCardFromCategory(catId) {
    const pool = getFilteredCardsForCategory(catId);
    if (!pool || pool.length === 0) return null;

    let queue = Array.isArray(state.deckQueues[catId]) ? [...state.deckQueues[catId]] : [];
    const validKeys = new Set(pool.map((c) => c._key));
    queue = queue.filter((key) => validKeys.has(key));

    let reshuffled = false;
    if (queue.length === 0) {
      queue = shuffleArray(pool.map((c) => c._key));
      if (queue.length > 1 && queue[0] === state.lastDrawnIds[catId]) {
        const first = queue.shift();
        queue.push(first);
      }
      reshuffled = state.lastDrawnIds[catId] !== null;
    }

    const nextKey = queue.shift();
    state.deckQueues[catId] = queue;
    state.lastDrawnIds[catId] = nextKey;
    saveState();

    if (reshuffled) {
      showToast(`🔀 Baralho de ${CATEGORIES[catId].name} baralhado novamente!`, 'warn');
    }

    return pool.find((c) => c._key === nextKey) || pool[0];
  }

  /* ------------------------------------------------------------------------
     Utilitários
     ------------------------------------------------------------------------ */
  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getTargetPerCategory() {
    return clamp(Number(getActiveRules().targetPerCategory) || 1, 1, 5);
  }

  function getTeamCategoryCount(team, catId) {
    const val = team && team.discs ? team.discs[catId] : 0;
    if (val === true) return 1;
    if (val === false || val == null) return 0;
    return Math.max(0, Number(val) || 0);
  }

  function isCategoryCompleted(team, catId) {
    return getTeamCategoryCount(team, catId) >= getTargetPerCategory();
  }

  function countTeamDiscs(team) {
    const target = getTargetPerCategory();
    return CATEGORY_ORDER.reduce((acc, catId) => acc + Math.min(getTeamCategoryCount(team, catId), target), 0);
  }

  function getTotalRequiredDiscs() {
    return CATEGORY_ORDER.length * getTargetPerCategory();
  }

  function hasAllDiscs(team) {
    return CATEGORY_ORDER.every((catId) => isCategoryCompleted(team, catId));
  }

  function getTeamInitials(team, idx) {
    const clean = (team.name || '').trim();
    if (!clean) return `E${idx + 1}`;
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function formatSeconds(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function showToast(message, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type === 'success' ? 'toast-success' : type === 'warn' ? 'toast-warn' : ''}`;
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  /* ------------------------------------------------------------------------
     Áudio Sintetizado (Web Audio API) & Contagem Falada EN (Web Speech API)
     ------------------------------------------------------------------------ */
  function getAudioContext() {
    if (!hasUserInteracted && !audioCtx) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, durationSec, startOffset = 0, type = 'sine', gainVal = 0.14) {
    if (!state.prefs.sound) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Silencioso se o browser bloquear áudio antes de interação
    }
  }

  // Som discreto a meio do tempo (50%)
  function playHalfwaySound() {
    playTone(587.33, 0.11, 0.0, 'sine', 0.11);
    playTone(880.0, 0.15, 0.11, 'sine', 0.11);
  }

  // Aviso curto aos 10 segundos restantes
  function playTenSecondWarningSound() {
    playTone(783.99, 0.1, 0.0, 'triangle', 0.16);
    playTone(783.99, 0.12, 0.14, 'triangle', 0.16);
  }

  // Bipecurto para fallback ou modo sem fala nos últimos 5s
  function playCountdownBeep(secLeft) {
    const baseFreq = secLeft === 1 ? 987.77 : 660 + (5 - secLeft) * 55;
    playTone(baseFreq, 0.11, 0.0, 'triangle', 0.16);
  }

  function cancelSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignorar
      }
    }
  }

  function pickEnglishVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) {
      return null;
    }
    try {
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      if (!voices || voices.length === 0) return null;
      return (
        voices.find((v) => /^en[-_]US$/i.test(v.lang)) ||
        voices.find((v) => /^en[-_]GB$/i.test(v.lang)) ||
        voices.find((v) => /^en\b/i.test(v.lang)) ||
        null
      );
    } catch {
      return null;
    }
  }

  // Fala "Five, four, three, two, one" em inglês com fallback automático para bipes Web Audio
  function speakEnglishCountdown(secLeft) {
    const word = COUNTDOWN_WORDS_EN[secLeft];
    if (!word) return 'none';

    const rules = getActiveRules();
    if (!state.prefs.sound) {
      return 'muted';
    }

    if (!rules.speechCountdown) {
      playCountdownBeep(secLeft);
      return 'beep-only';
    }

    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    const UtteranceCtor = typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null;

    if (!synth || typeof synth.speak !== 'function' || typeof UtteranceCtor !== 'function') {
      playCountdownBeep(secLeft);
      return 'beep-fallback';
    }

    try {
      const voice = pickEnglishVoice();
      const utterance = new UtteranceCtor(word);
      utterance.lang = voice ? voice.lang : 'en-US';
      if (voice) utterance.voice = voice;
      utterance.rate = 1.15;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      let errored = false;
      utterance.onerror = () => {
        if (!errored) {
          errored = true;
          timer.lastCountdownMode = 'beep-fallback';
          playCountdownBeep(secLeft);
          syncTimerStateToGame();
          updateTimerUI();
        }
      };

      if (typeof synth.cancel === 'function') {
        synth.cancel();
      }
      synth.speak(utterance);
      return 'speech';
    } catch {
      playCountdownBeep(secLeft);
      return 'beep-fallback';
    }
  }

  function playTimerExpiredSound() {
    playTone(587.33, 0.18, 0.0, 'triangle', 0.2);
    playTone(440.0, 0.18, 0.22, 'triangle', 0.2);
    playTone(349.23, 0.42, 0.44, 'sawtooth', 0.16);
  }

  function playSuccessSound() {
    playTone(523.25, 0.14, 0.0, 'sine', 0.15);
    playTone(659.25, 0.14, 0.11, 'sine', 0.15);
    playTone(783.99, 0.25, 0.22, 'sine', 0.17);
  }

  function playVictoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      playTone(f, idx === 3 ? 0.55 : 0.16, idx * 0.13, 'triangle', 0.18);
    });
  }

  function vibrateDevice(pattern) {
    if (!state.prefs.vibration || !hasUserInteracted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignorar
      }
    }
  }

  /* ------------------------------------------------------------------------
     Ecrã 1: Configuração Pré-Jogo (Bloqueada Após Iniciar)
     ------------------------------------------------------------------------ */
  function syncSetupArrays() {
    const s = state.setup;

    while (s.teams.length < s.teamCount) {
      const idx = s.teams.length;
      s.teams.push({
        name: `Equipa ${idx + 1}`,
        color: TEAM_COLOR_PALETTE[idx % TEAM_COLOR_PALETTE.length]
      });
    }
    if (s.teams.length > s.teamCount) {
      s.teams.length = s.teamCount;
    }

    if (s.playerCount < s.teamCount) {
      s.playerCount = s.teamCount;
    }

    while (s.players.length < s.playerCount) {
      const idx = s.players.length;
      s.players.push({
        name: '',
        teamIndex: idx % s.teamCount
      });
    }
    if (s.players.length > s.playerCount) {
      s.players.length = s.playerCount;
    }

    s.players.forEach((p, idx) => {
      if (s.distributionMode === 'auto') {
        p.teamIndex = idx % s.teamCount;
      } else {
        p.teamIndex = clamp(Number(p.teamIndex) || 0, 0, s.teamCount - 1);
      }
    });
  }

  function renderSetupScreen() {
    syncSetupArrays();
    const s = state.setup;
    const locked = isGameInProgress();
    const displayedRules = locked ? getActiveRules() : snapshotRulesFromSetup(s);

    // Banner de retomar partida guardada
    if (locked) {
      const curTeam = state.game.teams[state.game.currentTeamIndex];
      const totalDiscs = state.game.teams.reduce((sum, t) => sum + countTeamDiscs(t), 0);
      const modeTag = displayedRules.boardMode ? 'Com Tabuleiro' : 'Sem Tabuleiro';
      dom.resumeSubtitle.textContent = `${state.game.teams.length} equipas • ${modeTag} • ${displayedRules.timerDuration}s • Vez de ${curTeam ? curTeam.name : ''} • ${totalDiscs} discos`;
      dom.resumeBanner.classList.remove('hidden');
    } else {
      dom.resumeBanner.classList.add('hidden');
    }

    // Bloqueio completo das Opções da Partida & Anti-Batota durante partida ativa
    dom.setupRulesCard.classList.toggle('is-rules-locked', locked);
    dom.setupOptionsLockBanner.classList.toggle('hidden', !locked);

    dom.toggleBoardMode.disabled = locked;
    dom.toggleBoardMode.checked = Boolean(displayedRules.boardMode);

    renderPartyThemePicker(locked);

    const catTarget = clamp(Number(displayedRules.targetPerCategory) || 1, 1, 5);
    dom.setupCategoryTargetOptions.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('active', Number(btn.dataset.catTarget) === catTarget);
    });
    dom.partyTargetSummary.textContent = catTarget === 1
      ? 'Cada equipa tem de acertar 1× em cada uma das 5 cores (total: 5 discos).'
      : `Cada equipa tem de acertar ${catTarget}× em cada uma das 5 cores (total: ${catTarget * 5} pontos/discos).`;

    dom.setupTimerOptions.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('active', btn.dataset.seconds === String(displayedRules.timerDuration));
    });

    dom.toggleTimerAutostart.disabled = locked;
    dom.toggleTimerAutostart.checked = Boolean(displayedRules.timerAutoStart);

    dom.toggleSpeechCountdown.disabled = locked;
    dom.toggleSpeechCountdown.checked = Boolean(displayedRules.speechCountdown);

    dom.toggleReferee.disabled = locked;
    dom.toggleReferee.checked = Boolean(displayedRules.refereeMode);
    dom.refereeNameWrap.classList.toggle('hidden', !displayedRules.refereeMode);
    dom.inputRefereeName.disabled = locked;
    dom.inputRefereeName.value = locked ? displayedRules.refereeName : (s.refereeName || '');

    dom.toggleAllowSwapCard.disabled = locked;
    dom.toggleAllowSwapCard.checked = Boolean(displayedRules.allowSwapCard);

    dom.toggleAllowUndoCard.disabled = locked;
    dom.toggleAllowUndoCard.checked = Boolean(displayedRules.allowUndoCard);

    dom.toggleAllowResetTimer.disabled = locked;
    dom.toggleAllowResetTimer.checked = Boolean(displayedRules.allowResetTimer);

    // Stepper Equipas
    dom.teamsCountDisplay.textContent = String(s.teamCount);
    dom.btnTeamsMinus.disabled = s.teamCount <= 2;
    dom.btnTeamsPlus.disabled = s.teamCount >= 6;

    // Lista de Equipas
    dom.teamsList.innerHTML = '';
    s.teams.forEach((team, idx) => {
      const row = document.createElement('div');
      row.className = 'team-config-row';

      const colorBtn = document.createElement('button');
      colorBtn.type = 'button';
      colorBtn.className = 'color-swatch-btn';
      colorBtn.style.backgroundColor = team.color;
      colorBtn.title = 'Mudar cor da equipa';
      colorBtn.setAttribute('aria-label', `Mudar cor da ${team.name || `Equipa ${idx + 1}`}`);
      colorBtn.addEventListener('click', () => {
        const currentPos = TEAM_COLOR_PALETTE.indexOf(team.color);
        const nextPos = (currentPos + 1) % TEAM_COLOR_PALETTE.length;
        team.color = TEAM_COLOR_PALETTE[nextPos];
        saveState();
        renderSetupScreen();
      });

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 26;
      input.placeholder = `Equipa ${idx + 1}`;
      input.value = team.name;
      input.setAttribute('aria-label', `Nome da Equipa ${idx + 1}`);
      input.addEventListener('input', (e) => {
        team.name = e.target.value;
        saveState();
        renderTeamBalanceAndPlayerBadges();
      });

      row.appendChild(colorBtn);
      row.appendChild(input);
      dom.teamsList.appendChild(row);
    });

    // Stepper Jogadores
    dom.playersCountDisplay.textContent = String(s.playerCount);
    dom.btnPlayersMinus.disabled = s.playerCount <= s.teamCount;
    dom.btnPlayersPlus.disabled = s.playerCount >= 30;

    // Distribuição
    dom.btnDistAuto.classList.toggle('active', s.distributionMode === 'auto');
    dom.btnDistManual.classList.toggle('active', s.distributionMode === 'manual');

    renderPlayersConfigList();
    renderTeamBalanceSummary();
    dom.setupValidationError.classList.add('hidden');
  }

  function renderPartyThemePicker(locked) {
    if (!dom.partyThemeChips || !dom.btnPartyThemesAll) return;
    const selected = locked
      ? (getActiveRules().selectedThemes || ['all'])
      : (state.setup.selectedThemes || ['all']);
    const isAll = !selected.length || selected.includes('all');

    dom.btnPartyThemesAll.disabled = locked;
    dom.btnPartyThemesAll.classList.toggle('active', isAll);
    dom.btnPartyThemesAll.classList.toggle('is-selected', isAll);

    dom.partyThemeChips.innerHTML = '';
    availablePartyThemes.forEach((themeKey) => {
      const meta = formatThemeMeta(themeKey);
      const isPicked = !isAll && selected.includes(themeKey);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn theme-chip ${isPicked ? 'active is-selected' : ''}`;
      btn.dataset.partyTheme = themeKey;
      btn.disabled = locked;
      btn.textContent = `${meta.icon} ${meta.label}`;
      btn.addEventListener('click', () => {
        if (isGameInProgress()) return;
        let current = Array.isArray(state.setup.selectedThemes) ? [...state.setup.selectedThemes] : ['all'];
        if (current.includes('all')) {
          current = [themeKey];
        } else if (current.includes(themeKey)) {
          current = current.filter((t) => t !== themeKey);
        } else {
          current.push(themeKey);
        }
        if (current.length === 0 || current.length >= availablePartyThemes.length) {
          current = ['all'];
        }
        state.setup.selectedThemes = current;
        saveState();
        renderPartyThemePicker(false);
      });
      dom.partyThemeChips.appendChild(btn);
    });

    if (decksLoaded) {
      const totalSelectedCards = CATEGORY_ORDER.reduce(
        (sum, catId) => sum + getFilteredCardsForCategory(catId, selected).length,
        0
      );
      dom.partyThemesSummary.textContent = isAll
        ? `Todos os temas ativos (${totalSelectedCards} cartas no total).`
        : `${selected.length} ${selected.length === 1 ? 'tema selecionado' : 'temas selecionados'} (${totalSelectedCards} cartas).`;
    }
  }

  function renderPlayersConfigList() {
    const s = state.setup;
    dom.playersList.innerHTML = '';

    s.players.forEach((player, idx) => {
      const row = document.createElement('div');
      row.className = 'player-config-row has-nickname-select';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 26;
      input.placeholder = `Jogador ${idx + 1}`;
      input.value = player.name;
      input.setAttribute('aria-label', `Nome do Jogador ${idx + 1}`);
      input.addEventListener('input', (e) => {
        player.name = e.target.value;
        saveState();
      });

      row.appendChild(input);

      const nickSelect = createNicknameSelect(player.nicknameId || '', {
        onChange: (nickId) => {
          player.nicknameId = nickId;
          saveState();
        },
        onRefresh: renderPlayersConfigList
      });
      row.appendChild(nickSelect);

      if (s.distributionMode === 'auto') {
        const team = s.teams[player.teamIndex] || s.teams[0];
        const pill = document.createElement('span');
        pill.className = 'player-team-pill';
        pill.dataset.playerTeamPill = String(idx);
        pill.innerHTML = `<span class="balance-dot" style="background:${team.color}"></span><span>${escapeHtml(team.name.trim() || `Equipa ${player.teamIndex + 1}`)}</span>`;
        row.appendChild(pill);
      } else {
        const select = document.createElement('select');
        select.className = 'select-input player-team-select';
        select.setAttribute('aria-label', `Equipa do Jogador ${idx + 1}`);
        s.teams.forEach((t, tIdx) => {
          const opt = document.createElement('option');
          opt.value = String(tIdx);
          opt.textContent = t.name.trim() || `Equipa ${tIdx + 1}`;
          if (player.teamIndex === tIdx) opt.selected = true;
          select.appendChild(opt);
        });
        select.addEventListener('change', (e) => {
          player.teamIndex = Number(e.target.value);
          saveState();
          renderTeamBalanceSummary();
        });
        row.appendChild(select);
      }

      dom.playersList.appendChild(row);
    });
  }

  function renderTeamBalanceAndPlayerBadges() {
    renderTeamBalanceSummary();
    const s = state.setup;
    if (s.distributionMode === 'auto') {
      s.players.forEach((p, idx) => {
        const pill = dom.playersList.querySelector(`[data-player-team-pill="${idx}"]`);
        if (pill) {
          const team = s.teams[p.teamIndex] || s.teams[0];
          pill.innerHTML = `<span class="balance-dot" style="background:${team.color}"></span><span>${escapeHtml(team.name.trim() || `Equipa ${p.teamIndex + 1}`)}</span>`;
        }
      });
    } else {
      const selects = dom.playersList.querySelectorAll('select.player-team-select');
      selects.forEach((sel, idx) => {
        const currentVal = s.players[idx].teamIndex;
        Array.from(sel.options).forEach((opt, tIdx) => {
          opt.textContent = s.teams[tIdx].name.trim() || `Equipa ${tIdx + 1}`;
        });
        sel.value = String(currentVal);
      });
    }
  }

  function renderTeamBalanceSummary() {
    const s = state.setup;
    const counts = new Array(s.teamCount).fill(0);
    s.players.forEach((p) => {
      if (counts[p.teamIndex] !== undefined) counts[p.teamIndex]++;
    });

    dom.teamBalanceSummary.innerHTML = '';
    s.teams.forEach((team, idx) => {
      const count = counts[idx];
      const chip = document.createElement('span');
      chip.className = `balance-chip ${count === 0 ? 'empty-warn' : ''}`;
      const label = team.name.trim() || `Equipa ${idx + 1}`;
      chip.innerHTML = `<span class="balance-dot" style="background:${team.color}"></span>${escapeHtml(label)}: <strong>${count}</strong>`;
      dom.teamBalanceSummary.appendChild(chip);
    });
  }

  function shufflePlayersDistribution() {
    const s = state.setup;
    const shuffled = shuffleArray(s.players);
    shuffled.forEach((p, idx) => {
      p.teamIndex = idx % s.teamCount;
    });
    s.players = shuffled;
    saveState();
    renderSetupScreen();
    showToast('🔀 Jogadores distribuídos aleatoriamente pelas equipas!', 'success');
  }

  function startNewGameFromSetup() {
    if (!decksLoaded) {
      showToast('A carregar os baralhos de cartas...', 'warn');
      return;
    }

    const s = state.setup;
    const teamsPayload = s.teams.map((t, tIdx) => {
      const memberProfiles = s.players
        .map((p, pIdx) => ({ ...p, fallbackNum: pIdx + 1 }))
        .filter((p) => p.teamIndex === tIdx)
        .map((p) => {
          const nick = getNicknameById(p.nicknameId);
          return {
            name: p.name.trim() || (nick ? nick.name : `Jogador ${p.fallbackNum}`),
            nicknameId: nick ? nick.id : ''
          };
        });

      return {
        id: `team-${tIdx + 1}`,
        name: t.name.trim() || `Equipa ${tIdx + 1}`,
        color: t.color,
        players: memberProfiles.map((m) => m.name),
        playerProfiles: memberProfiles,
        discs: {
          verde: 0,
          amarelo: 0,
          azul: 0,
          rosa: 0,
          roxo: 0
        },
        nextPlayerIndex: 0,
        position: 0
      };
    });

    const emptyTeam = teamsPayload.find((t) => t.players.length === 0);
    if (emptyTeam) {
      dom.setupValidationError.textContent = `A equipa «${emptyTeam.name}» não tem nenhum jogador. Atribui pelo menos 1 jogador a cada equipa.`;
      dom.setupValidationError.classList.remove('hidden');
      dom.setupValidationError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    dom.setupValidationError.classList.add('hidden');

    // Congela todas as regras no início da partida (anti-batota)
    const frozenRules = isGameInProgress()
      ? { ...getActiveRules() }
      : snapshotRulesFromSetup(s);

    state.game = {
      active: true,
      boardMode: frozenRules.boardMode,
      rules: frozenRules,
      teams: teamsPayload,
      currentTeamIndex: 0,
      phase: 'choose',
      activeCategory: null,
      activeCard: null,
      cardSource: '',
      committedRoll: null,
      pendingMove: null,
      isFinalChallenge: false,
      answerRevealed: false,
      hasPeeked: false,
      skipsUsedThisRound: 0,
      timerState: null,
      winnerTeamIndex: null
    };

    state.view = 'game';
    freeChoiceActive = false;
    highlightedTileIndex = null;
    // Garante que os baralhos respeitam exatamente os temas escolhidos para esta partida
    CATEGORY_ORDER.forEach((catId) => {
      const pool = getFilteredCardsForCategory(catId, frozenRules.selectedThemes);
      state.deckQueues[catId] = shuffleArray(pool.map((c) => c._key));
    });
    resetTimerTo(frozenRules.timerDuration, false);
    saveState();
    switchScreen('game');
    renderGameScreen();
    showToast(
      frozenRules.boardMode ? '🎲 Jogo com Tabuleiro iniciado! Boa sorte!' : '🎉 Jogo iniciado! Boa sorte a todas as equipas!',
      'success'
    );
  }

  function startSameTeamsNewGame() {
    if (!state.game) {
      startNewGameFromSetup();
      return;
    }
    stopConfetti();
    cancelSpeech();
    const rules = getActiveRules();
    state.game.teams.forEach((team) => {
      CATEGORY_ORDER.forEach((catId) => {
        team.discs[catId] = 0;
      });
      team.nextPlayerIndex = 0;
      team.position = 0;
    });
    state.game.active = true;
    state.game.currentTeamIndex = 0;
    state.game.phase = 'choose';
    state.game.activeCategory = null;
    state.game.activeCard = null;
    state.game.cardSource = '';
    state.game.committedRoll = null;
    state.game.pendingMove = null;
    state.game.isFinalChallenge = false;
    state.game.answerRevealed = false;
    state.game.hasPeeked = false;
    state.game.skipsUsedThisRound = 0;
    state.game.timerState = null;
    state.game.winnerTeamIndex = null;
    state.view = 'game';
    freeChoiceActive = false;
    highlightedTileIndex = null;
    resetTimerTo(rules.timerDuration, false);
    saveState();
    switchScreen('game');
    renderGameScreen();
    showToast('🔄 Nova partida iniciada com as mesmas equipas!', 'success');
  }

  function discardActiveGameToSetup() {
    stopTimerInterval();
    cancelSpeech();
    timer.running = false;
    stopConfetti();
    state.game = null;
    state.view = 'setup';
    freeChoiceActive = false;
    highlightedTileIndex = null;
    saveState();
    switchScreen('setup');
    renderSetupScreen();
    showToast('Partida terminada. Todas as opções estão desbloqueadas!', 'info');
  }

  /* ------------------------------------------------------------------------
     Hub Principal & Navegação entre Jogos
     ------------------------------------------------------------------------ */
  function hideAllScreens() {
    [
      dom.screenHub,
      dom.screenStats,
      dom.screenSetup,
      dom.screenGame,
      dom.screenVictory,
      dom.screenEscalaSetup,
      dom.screenEscalaGame,
      dom.screenEscalaVictory,
      dom.screenAvalonSetup,
      dom.screenAvalonGame,
      dom.screenAvalonVictory,
      dom.screenImpostorSetup,
      dom.screenImpostorGame,
      dom.screenDuelosSetup,
      dom.screenDuelosGame,
      dom.screenCadeia5sSetup,
      dom.screenCadeia5sGame
    ].forEach((el) => {
      if (el) el.classList.add('hidden');
    });
  }

  function refreshHubBadges() {
    if (dom.hubBadgePartyActive) {
      dom.hubBadgePartyActive.classList.toggle('hidden', !isGameInProgress());
    }
    if (dom.hubBadgeEscalaActive) {
      const escalaActive = Boolean(escalaController && escalaController.isGameInProgress());
      dom.hubBadgeEscalaActive.classList.toggle('hidden', !escalaActive);
    }
    if (dom.hubBadgeAvalonActive) {
      const avalonActive = Boolean(avalonController && avalonController.isGameInProgress());
      dom.hubBadgeAvalonActive.classList.toggle('hidden', !avalonActive);
    }
    if (dom.hubBadgeImpostorActive) {
      const impActive = Boolean(impostorController && impostorController.isGameInProgress());
      dom.hubBadgeImpostorActive.classList.toggle('hidden', !impActive);
    }
    if (dom.hubBadgeDuelosActive) {
      const duelosActive = Boolean(duelosController && duelosController.isGameInProgress());
      dom.hubBadgeDuelosActive.classList.toggle('hidden', !duelosActive);
    }
    if (dom.hubBadgeCadeia5sActive) {
      const cadeia5sActive = Boolean(cadeia5sController && cadeia5sController.isGameInProgress());
      dom.hubBadgeCadeia5sActive.classList.toggle('hidden', !cadeia5sActive);
    }
  }

  function setActiveHubArea(area) {
    currentHubArea = area;
    try {
      localStorage.setItem(HUB_AREA_KEY, area);
    } catch {
      // Ignorar
    }

    dom.btnGoHub.classList.toggle('hidden', area === 'hub');
    if (area === 'hub') {
      dom.topbarTitle.textContent = 'Party Hub';
    } else if (area === 'stats') {
      dom.topbarTitle.textContent = 'Estatísticas';
    } else if (area === 'party') {
      dom.topbarTitle.textContent = 'Party Game';
    } else if (area === 'escala') {
      dom.topbarTitle.textContent = 'Na Escala';
    } else if (area === 'avalon') {
      dom.topbarTitle.textContent = 'Avalon';
    } else if (area === 'impostor') {
      dom.topbarTitle.textContent = 'Impostor';
    } else if (area === 'duelos') {
      dom.topbarTitle.textContent = 'Duelos';
    } else if (area === 'cadeia5s') {
      dom.topbarTitle.textContent = 'Cadeia 5s';
    }
  }

  function openHubScreen() {
    if (timer.running) {
      pauseTimer();
    }
    if (cadeia5sController && typeof cadeia5sController.pauseIfRunning === 'function') {
      cadeia5sController.pauseIfRunning();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('hub');
    dom.screenHub.classList.remove('hidden');
    refreshHubBadges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openPartyGameArea() {
    stopConfetti();
    setActiveHubArea('party');

    if (state.game && state.game.active && state.game.committedRoll) {
      switchScreen('game');
      commitPendingRollToCard();
      return;
    }

    if (state.game && state.game.active && state.view === 'game') {
      switchScreen('game');
      if (state.game.phase === 'card') {
        restoreTimerFromGameState();
      }
      renderGameScreen();
      // Se recarregou a meio de um movimento automático no grafo, retoma os passos restantes
      if (state.game.phase === 'choose' && state.game.pendingMove) {
        resumePendingBoardMoveAfterReload();
      }
    } else if (state.game && state.game.phase === 'victory' && state.view === 'victory') {
      switchScreen('victory');
      renderVictoryScreen();
    } else {
      switchScreen('setup');
      renderSetupScreen();
    }
  }

  function openEscalaGameArea() {
    if (timer.running) {
      pauseTimer();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('escala');
    if (escalaController && typeof escalaController.open === 'function') {
      escalaController.open();
    }
  }

  function openAvalonGameArea() {
    if (timer.running) {
      pauseTimer();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('avalon');
    if (avalonController && typeof avalonController.open === 'function') {
      avalonController.open();
    }
  }

  function openImpostorGameArea() {
    if (timer.running) {
      pauseTimer();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('impostor');
    if (impostorController && typeof impostorController.open === 'function') {
      impostorController.open();
    }
  }

  function openDuelosGameArea() {
    if (timer.running) {
      pauseTimer();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('duelos');
    if (duelosController && typeof duelosController.open === 'function') {
      duelosController.open();
    }
  }

  function openCadeia5sGameArea() {
    if (timer.running) {
      pauseTimer();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('cadeia5s');
    if (cadeia5sController && typeof cadeia5sController.open === 'function') {
      cadeia5sController.open();
    }
  }

  function requestGoToHub() {
    const partyActiveInGame =
      currentHubArea === 'party' && isGameInProgress() && state.view === 'game';
    const escalaActiveInGame =
      currentHubArea === 'escala' &&
      Boolean(escalaController && escalaController.isActivelyPlaying());
    const avalonActiveInGame =
      currentHubArea === 'avalon' &&
      Boolean(avalonController && avalonController.isActivelyPlaying());
    const impostorActiveInGame =
      currentHubArea === 'impostor' &&
      Boolean(impostorController && impostorController.isActivelyPlaying());
    const duelosActiveInGame =
      currentHubArea === 'duelos' &&
      Boolean(duelosController && duelosController.isActivelyPlaying());
    const cadeia5sActiveInGame =
      currentHubArea === 'cadeia5s' &&
      Boolean(cadeia5sController && cadeia5sController.isActivelyPlaying());

    if (
      partyActiveInGame ||
      escalaActiveInGame ||
      avalonActiveInGame ||
      impostorActiveInGame ||
      duelosActiveInGame ||
      cadeia5sActiveInGame
    ) {
      if (cadeia5sActiveInGame && cadeia5sController && typeof cadeia5sController.pauseIfRunning === 'function') {
        cadeia5sController.pauseIfRunning();
      }
      openModal(dom.modalConfirmHub);
      return;
    }
    openHubScreen();
  }

  function switchScreen(viewName) {
    state.view = viewName;
    hideAllScreens();
    if (currentHubArea !== 'party') {
      setActiveHubArea('party');
    }
    dom.screenSetup.classList.toggle('hidden', viewName !== 'setup');
    dom.screenGame.classList.toggle('hidden', viewName !== 'game');
    dom.screenVictory.classList.toggle('hidden', viewName !== 'victory');
    dom.modalGameControls.classList.toggle('hidden', viewName === 'setup');

    if (viewName !== 'victory') {
      stopConfetti();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Mapa de Jogo Assimétrico em Grafo SVG (Loops, Bifurcações & Órbita de Peões)
     ------------------------------------------------------------------------ */
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  // Ícones SVG minimalistas inline (grelha 24x24, traço arredondado)
  const MAP_ICONS = {
    verde: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1z"/><path d="M14 7l3 3"/>',
    amarelo: '<circle cx="12" cy="4.6" r="2"/><path d="M12 7.2v6"/><path d="M12 13.2l-4 7"/><path d="M12 13.2l4 7"/><path d="M5 8.6l7 1.6 7-4.2"/>',
    azul: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
    rosa: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    roxo: '<path d="M8.8 9.2a3.2 3.2 0 1 1 4.5 2.9c-.8.4-1.3 1-1.3 1.9V15"/><path d="M12 19.2v.1"/>',
    flag: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 4"/><path d="M16 6h2.5a2.5 2.5 0 0 1-2.6 4"/><path d="M12 13v4"/><path d="M8.5 20.5h7"/><path d="M10 17h4v3.5h-4z"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z" fill="currentColor"/>',
    fork: '<path d="M12 21v-7"/><path d="M12 14L6.5 7.5"/><path d="M12 14l5.5-6.5"/><path d="M6 11.5V7h4.5"/><path d="M18 11.5V7h-4.5"/>',
    loop: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3.5V8h-4.5"/>'
  };

  function mapIconSvg(name, size = 16, extraClass = '') {
    return `<svg class="map-icon ${extraClass}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MAP_ICONS[name] || ''}</svg>`;
  }

  function appendMapIcon(parent, name, cx, cy, size, cls = '') {
    const s = size / 24;
    const g = svgEl('g', {
      class: cls,
      transform: `translate(${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)}) scale(${s.toFixed(4)})`,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2.4,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    g.innerHTML = MAP_ICONS[name] || '';
    parent.appendChild(g);
    return g;
  }

  function shadeHex(hex, amt) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    let r = (n >> 16) & 255;
    let gr = (n >> 8) & 255;
    let b = n & 255;
    const t = amt < 0 ? 0 : 255;
    const p = Math.abs(amt);
    r = Math.round((t - r) * p + r);
    gr = Math.round((t - gr) * p + gr);
    b = Math.round((t - b) * p + b);
    return `#${((1 << 24) | (r << 16) | (gr << 8) | b).toString(16).slice(1)}`;
  }

  function getNodeRadius(node) {
    if (node.start) return 22;
    return node.special ? 19.5 : 18;
  }

  // Gradientes por categoria (gerados uma vez a partir de CATEGORIES)
  function ensureBoardDefs() {
    const svg = dom.boardGraphSvg;
    if (!svg || svg.querySelector('#node-grad-verde')) return;
    let defs = svg.querySelector('defs');
    if (!defs) {
      defs = svgEl('defs');
      svg.insertBefore(defs, svg.firstChild);
    }
    Object.values(CATEGORIES).forEach((cat) => {
      const lg = svgEl('linearGradient', { id: `node-grad-${cat.id}`, x1: 0, y1: 0, x2: 0.35, y2: 1 });
      lg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': shadeHex(cat.color, 0.42) }));
      lg.appendChild(svgEl('stop', { offset: '58%', 'stop-color': cat.color }));
      lg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': shadeHex(cat.color, -0.14) }));
      defs.appendChild(lg);
    });
    const islandGrad = svgEl('radialGradient', { id: 'map-island-grad', cx: '38%', cy: '44%', r: '66%' });
    islandGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--map-island-a)' }));
    islandGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'var(--map-island-b)' }));
    defs.appendChild(islandGrad);
  }

  // ---- Geometria das estradas (Catmull-Rom → Bézier cúbica) ----
  function edgeBranch(from, to) {
    return to.branchType !== 'main' ? to.branchType : from.branchType;
  }

  function pickPrevNode(nodeId, hint) {
    const preds = BOARD_GRAPH.filter((n) => n.next.includes(nodeId));
    const own = BOARD_GRAPH[nodeId].branchType;
    return preds.find((n) => n.branchType === hint) || preds.find((n) => n.branchType === own) || preds[0] || null;
  }

  function pickNextNode(nodeId, hint) {
    const node = BOARD_GRAPH[nodeId];
    const byHint = node.next.find((id) => BOARD_GRAPH[id].branchType === hint);
    const byOwn = node.next.find((id) => BOARD_GRAPH[id].branchType === node.branchType);
    const id = byHint !== undefined ? byHint : (byOwn !== undefined ? byOwn : node.next[0]);
    return BOARD_GRAPH[id] || null;
  }

  function buildEdgeGeometry(from, to) {
    const hint = edgeBranch(from, to);
    const p0 = pickPrevNode(from.id, hint) || from;
    const p3 = pickNextNode(to.id, hint) || to;
    const k = 0.18;
    const a = { x: from.x, y: from.y };
    const b = { x: to.x, y: to.y };
    const c1 = { x: a.x + (b.x - p0.x) * k, y: a.y + (b.y - p0.y) * k };
    const c2 = { x: b.x - (p3.x - a.x) * k, y: b.y - (p3.y - a.y) * k };
    const f = (v) => v.toFixed(1);
    return {
      a, b, c1, c2, branch: hint,
      seg: `C ${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(b.x)} ${f(b.y)}`,
      d: `M ${f(a.x)} ${f(a.y)} C ${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(b.x)} ${f(b.y)}`
    };
  }

  function cubicPoint(gm, t) {
    const mt = 1 - t;
    const A = mt * mt * mt;
    const B = 3 * mt * mt * t;
    const C = 3 * mt * t * t;
    const D = t * t * t;
    return {
      x: A * gm.a.x + B * gm.c1.x + C * gm.c2.x + D * gm.b.x,
      y: A * gm.a.y + B * gm.c1.y + C * gm.c2.y + D * gm.b.y
    };
  }

  function cubicAngle(gm, t) {
    const mt = 1 - t;
    const dx = 3 * mt * mt * (gm.c1.x - gm.a.x) + 6 * mt * t * (gm.c2.x - gm.c1.x) + 3 * t * t * (gm.b.x - gm.c2.x);
    const dy = 3 * mt * mt * (gm.c1.y - gm.a.y) + 6 * mt * t * (gm.c2.y - gm.c1.y) + 3 * t * t * (gm.b.y - gm.c2.y);
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  }

  function closedSmoothPath(pts) {
    const n = pts.length;
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < n; i += 1) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    return `${d} Z`;
  }

  // ---- Movimento: saídas válidas (sem auto-laços nem voltar atrás no mesmo passo) ----
  function getNodeExits(node) {
    const exits = (node && Array.isArray(node.next) ? node.next : [])
      .filter((id) => id !== node.id && BOARD_GRAPH[id]);
    return exits.length ? exits : [((node ? node.id : 0) + 1) % BOARD_GRAPH.length];
  }

  function getAutoStepTarget(node, prevNodeId) {
    const exits = getNodeExits(node);
    const forward = exits.filter((id) => id !== prevNodeId);
    return (forward.length ? forward : exits)[0];
  }

  function simulateBranchDestination(firstNextId, remainingSteps, originId = null) {
    let cur = firstNextId;
    let prev = originId;
    let left = Math.max(0, remainingSteps - 1);
    let hitsAnotherFork = false;
    const route = [firstNextId];
    let guard = 0;

    while (left > 0 && guard < 12) {
      guard += 1;
      const node = BOARD_GRAPH[cur];
      if (!node) break;
      if (getNodeExits(node).length > 1) {
        hitsAnotherFork = true;
        break;
      }
      const nxt = getAutoStepTarget(node, prev);
      prev = cur;
      cur = nxt;
      route.push(cur);
      left -= 1;
    }

    return {
      firstNode: BOARD_GRAPH[firstNextId],
      finalNode: BOARD_GRAPH[cur],
      route,
      hitsAnotherFork
    };
  }

  // Peões em órbita no arco superior da casa (nunca tapam ícone nem número)
  function computePawnOrbit(slot, total, baseR) {
    if (total <= 1) {
      const a = -Math.PI / 4;
      const d = baseR + 4;
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: 9 };
    }
    const pawnR = total >= 4 ? 7 : 8;
    const span = Math.min(Math.PI, (total - 1) * 0.9);
    const step = span / (total - 1);
    const orbit = Math.max(baseR + pawnR - 2, (pawnR + 1) / Math.sin(step / 2));
    const angle = -Math.PI / 2 - span / 2 + slot * step;
    return { dx: Math.cos(angle) * orbit, dy: Math.sin(angle) * orbit, r: pawnR };
  }

  // ---- Fundo orgânico (ilha + lagos no interior dos laços) ----
  const MAP_ISLAND_POINTS = [
    [22, 330], [10, 240], [14, 150], [20, 84], [62, 22], [150, 10], [232, 12], [300, 8],
    [374, 36], [406, 118], [394, 208], [410, 280], [412, 350], [376, 394], [300, 396],
    [204, 384], [120, 394], [44, 384]
  ];

  function renderBoardBackdrop() {
    const layer = dom.boardBgLayer;
    if (!layer || layer.childElementCount > 0) return;

    layer.appendChild(svgEl('path', { d: closedSmoothPath(MAP_ISLAND_POINTS), class: 'map-island' }));
    layer.appendChild(svgEl('ellipse', { cx: 150, cy: 206, rx: 92, ry: 104, class: 'map-meadow' }));

    // Lago no interior do Circuito Panorâmico
    layer.appendChild(svgEl('ellipse', { cx: 300, cy: 132, rx: 28, ry: 36, class: 'map-lake' }));
    appendMapIcon(layer, 'loop', 300, 122, 15, 'map-lake-icon');
    const lakeTxt = svgEl('text', { x: 300, y: 146, class: 'map-lake-label' });
    lakeTxt.textContent = 'Circuito';
    layer.appendChild(lakeTxt);

    // Lago da Rotunda
    layer.appendChild(svgEl('circle', { cx: 332, cy: 326, r: 15, class: 'map-lake' }));
    appendMapIcon(layer, 'loop', 332, 326, 14, 'map-lake-icon');

    // Etiqueta da Partida (por baixo da casa 1, sem tocar em estradas)
    const start = BOARD_GRAPH.find((n) => n.start) || BOARD_GRAPH[0];
    const pill = svgEl('g', { class: 'map-start-pill' });
    pill.appendChild(svgEl('rect', { x: start.x - 40, y: start.y + 34, width: 64, height: 19, rx: 9.5, class: 'map-start-pill-bg' }));
    appendMapIcon(pill, 'flag', start.x - 28, start.y + 43.5, 11, 'map-start-pill-icon');
    const pillTxt = svgEl('text', { x: start.x + 0, y: start.y + 44, class: 'map-start-pill-text' });
    pillTxt.textContent = 'PARTIDA';
    pill.appendChild(pillTxt);
    layer.appendChild(pill);
  }

  function renderBoardGraphEdges(pendingMove) {
    const layer = dom.boardEdgesLayer;
    layer.innerHTML = '';
    const isForking = Boolean(pendingMove && pendingMove.awaitingFork && Array.isArray(pendingMove.forkOptions));
    layer.classList.toggle('is-forking', isForking);

    const gShadow = svgEl('g', { class: 'road-shadow', transform: 'translate(0 3)', filter: 'url(#road-blur)' });
    const gBorder = svgEl('g', { class: 'road-border' });
    const gFill = svgEl('g', { class: 'road-fill' });
    const gShine = svgEl('g', { class: 'road-shine' });
    const gArrows = svgEl('g', { class: 'road-arrows' });

    BOARD_GRAPH.forEach((node) => {
      node.next.forEach((targetId) => {
        const target = BOARD_GRAPH[targetId];
        if (!target) return;
        const gm = buildEdgeGeometry(node, target);
        const branchCls = `branch-${gm.branch}`;
        gShadow.appendChild(svgEl('path', { d: gm.d }));
        gBorder.appendChild(svgEl('path', { d: gm.d, class: branchCls }));
        gFill.appendChild(svgEl('path', { d: gm.d, class: branchCls }));
        gShine.appendChild(svgEl('path', { d: gm.d }));
        const mid = cubicPoint(gm, 0.5);
        const ang = cubicAngle(gm, 0.5);
        gArrows.appendChild(svgEl('path', {
          d: 'M -2.6 -3.4 L 2.2 0 L -2.6 3.4',
          transform: `translate(${mid.x.toFixed(1)} ${mid.y.toFixed(1)}) rotate(${ang.toFixed(1)})`,
          class: 'road-chevron'
        }));
      });
    });

    [gShadow, gBorder, gFill, gShine, gArrows].forEach((g) => layer.appendChild(g));

    // Bifurcação ativa: rotas A/B com brilho, setas animadas e etiquetas clicáveis
    if (isForking) {
      const origin = BOARD_GRAPH[pendingMove.currentNodeId];
      if (!origin) return;
      const accents = ['#38bdf8', '#fbbf24'];
      pendingMove.forkOptions.forEach((targetId, optIdx) => {
        const target = BOARD_GRAPH[targetId];
        if (!target) return;
        const sim = simulateBranchDestination(targetId, pendingMove.stepsRemaining, origin.id);
        const chain = [origin.id, ...sim.route];
        let d = '';
        let firstGeom = null;
        for (let i = 0; i < chain.length - 1; i += 1) {
          const gm = buildEdgeGeometry(BOARD_GRAPH[chain[i]], BOARD_GRAPH[chain[i + 1]]);
          if (i === 0) {
            firstGeom = gm;
            d = gm.d;
          } else {
            d += ` ${gm.seg}`;
          }
        }
        const letter = optIdx === 0 ? 'A' : 'B';
        const grp = svgEl('g', { class: `fork-route ${optIdx === 0 ? 'is-a' : 'is-b'}`, role: 'button', 'aria-label': `Escolher Caminho ${letter}` });
        grp.style.setProperty('--fork-accent', accents[optIdx]);
        grp.appendChild(svgEl('path', { d, class: 'fork-route-glow', filter: 'url(#road-blur)' }));
        grp.appendChild(svgEl('path', { d, class: 'fork-route-core' }));
        grp.appendChild(svgEl('path', { d, class: 'fork-route-flow' }));
        grp.appendChild(svgEl('path', { d: firstGeom.d, class: 'fork-route-hit' }));

        // Destino previsto (se não parar noutra bifurcação)
        if (!sim.hitsAnotherFork && sim.finalNode) {
          grp.appendChild(svgEl('circle', {
            cx: sim.finalNode.x,
            cy: sim.finalNode.y,
            r: getNodeRadius(sim.finalNode) + 8,
            class: 'fork-route-target'
          }));
        }

        // Etiqueta A/B + seta na primeira aresta (t=0.58 evita colisão com peão na casa de origem)
        const p = cubicPoint(firstGeom, 0.58);
        const ang = cubicAngle(firstGeom, 0.58);
        const tag = svgEl('g', { class: 'fork-route-tag', transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})` });
        tag.appendChild(svgEl('circle', { r: 10.5, class: 'fork-route-tag-bg' }));
        const arrow = svgEl('path', { d: 'M -4 -4.6 L 2.2 0 L -4 4.6', class: 'fork-route-tag-arrow', transform: `rotate(${ang.toFixed(1)}) translate(13 0)` });
        tag.appendChild(arrow);
        const tt = svgEl('text', { x: 0, y: 0.5, class: 'fork-route-tag-text' });
        tt.textContent = letter;
        tag.appendChild(tt);
        grp.appendChild(tag);

        grp.addEventListener('click', () => chooseForkBranch(optIdx));
        layer.appendChild(grp);
      });
    }
  }

  function renderBoardCenterMedallion(anyFinalist) {
    const layer = dom.boardCenterLayer;
    layer.innerHTML = '';
    const { x: cx, y: cy, r } = BOARD_HUB;

    layer.appendChild(svgEl('circle', { cx, cy: cy + 3, r, class: 'graph-center-base' }));
    layer.appendChild(svgEl('circle', { cx, cy, r, class: `graph-center-bg ${anyFinalist ? 'has-finalist' : ''}`, filter: 'url(#map-soft-shadow)' }));
    layer.appendChild(svgEl('circle', { cx, cy, r: r - 5, class: `graph-center-ring ${anyFinalist ? 'has-finalist' : ''}` }));

    const dotColors = CATEGORY_ORDER.map((id) => CATEGORIES[id].color);
    dotColors.forEach((col, i) => {
      layer.appendChild(svgEl('circle', { cx: cx + (i - 2) * 10, cy: cy - 31, r: 3.6, fill: col, class: 'graph-center-dot' }));
    });

    appendMapIcon(layer, 'trophy', cx, cy - 10, 22, 'graph-center-trophy');

    const lbl = svgEl('text', { x: cx, y: cy + 15, class: 'graph-center-title' });
    lbl.textContent = 'FASE FINAL';
    layer.appendChild(lbl);

    const sub = svgEl('text', { x: cx, y: cy + 28, class: 'graph-center-sub' });
    sub.textContent = anyFinalist ? 'Desafio ativo!' : 'Junta 5 discos';
    layer.appendChild(sub);
  }

  function renderBoardGraphNodes(pendingMove, activeNodeId) {
    dom.boardNodesLayer.innerHTML = '';
    const isAwaitingFork = Boolean(pendingMove && pendingMove.awaitingFork && Array.isArray(pendingMove.forkOptions));
    const optA = isAwaitingFork ? pendingMove.forkOptions[0] : -1;
    const optB = isAwaitingFork ? pendingMove.forkOptions[1] : -1;

    BOARD_GRAPH.forEach((node) => {
      const cat = CATEGORIES[node.cat];
      const isChoiceA = node.id === optA;
      const isChoiceB = node.id === optB;
      const isForkOrigin = isAwaitingFork && node.id === pendingMove.currentNodeId;
      const isHighlighted = highlightedTileIndex === node.id;
      const isFork = getNodeExits(node).length > 1;
      const r = getNodeRadius(node);
      const { x, y } = node;

      const gEl = svgEl('g', {
        class: [
          'graph-node-group',
          node.special ? 'is-special' : '',
          node.start ? 'is-start' : '',
          isFork ? 'is-fork' : '',
          isForkOrigin ? 'is-fork-origin' : '',
          isHighlighted ? 'is-highlighted' : '',
          node.id === activeNodeId ? 'is-current' : '',
          isChoiceA || isChoiceB ? 'is-clickable' : ''
        ].filter(Boolean).join(' '),
        'data-node-id': String(node.id)
      });

      const title = svgEl('title');
      title.textContent = `Casa ${node.id + 1} — ${cat.name}${node.special ? ' (disco ★)' : ''}${isFork ? ' · bifurcação' : ''}${node.start ? ' · Partida' : ''}`;
      gEl.appendChild(title);

      if (isChoiceA || isChoiceB) {
        gEl.appendChild(svgEl('circle', { cx: x, cy: y, r: r + 6, class: `graph-node-choice-ring ${isChoiceA ? 'is-a' : 'is-b'}` }));
      }
      if (node.id === activeNodeId || isForkOrigin) {
        gEl.appendChild(svgEl('circle', { cx: x, cy: y, r: r + 5, class: 'graph-node-current-ring' }));
      }
      if (node.start) {
        gEl.appendChild(svgEl('circle', { cx: x, cy: y, r: r + 4.5, class: 'graph-node-start-ring' }));
      }

      // Base 3D (lateral mais escura) + topo em gradiente + brilho
      gEl.appendChild(svgEl('circle', { cx: x, cy: y + 3, r, fill: shadeHex(cat.color, -0.38), class: 'graph-node-base' }));
      gEl.appendChild(svgEl('circle', { cx: x, cy: y, r, fill: `url(#node-grad-${cat.id})`, class: 'graph-node-circle', filter: 'url(#map-soft-shadow)' }));
      gEl.appendChild(svgEl('ellipse', { cx: x - r * 0.12, cy: y - r * 0.5, rx: r * 0.58, ry: r * 0.26, class: 'graph-node-gloss' }));

      appendMapIcon(gEl, cat.id, x, y - 2, node.start ? 18 : 15.5, 'graph-node-icon');

      // Badge do número (limpo, por baixo do ícone)
      const label = String(node.id + 1);
      const bw = label.length > 1 ? 17 : 12;
      gEl.appendChild(svgEl('rect', { x: x - bw / 2, y: y + r - 7, width: bw, height: 12, rx: 6, class: 'graph-node-num-bg' }));
      const numEl = svgEl('text', { x, y: y + r - 0.6, class: 'graph-node-num' });
      numEl.textContent = label;
      gEl.appendChild(numEl);

      // Disco ★ (canto inferior esquerdo) e Bifurcação (canto inferior direito)
      if (node.special) {
        const sx = x - r * 0.92;
        const sy = y + r * 0.36;
        gEl.appendChild(svgEl('circle', { cx: sx, cy: sy, r: 6.6, class: 'graph-node-star-bg' }));
        appendMapIcon(gEl, 'star', sx, sy, 9, 'graph-node-star');
      }
      if (isFork) {
        const fx = x + r * 0.92;
        const fy = y + r * 0.36;
        gEl.appendChild(svgEl('circle', { cx: fx, cy: fy, r: 6.6, class: 'graph-node-fork-bg' }));
        appendMapIcon(gEl, 'fork', fx, fy, 9, 'graph-node-fork');
      }

      if (isChoiceA || isChoiceB) {
        gEl.setAttribute('role', 'button');
        gEl.setAttribute('aria-label', `Escolher Caminho ${isChoiceA ? 'A' : 'B'} (Casa ${node.id + 1})`);
        gEl.addEventListener('click', () => chooseForkBranch(isChoiceA ? 0 : 1));
      }

      dom.boardNodesLayer.appendChild(gEl);
    });
  }

  function renderForkChoicePanel(pendingMove) {
    if (!pendingMove || !pendingMove.awaitingFork || !Array.isArray(pendingMove.forkOptions)) {
      dom.boardForkPanel.classList.add('hidden');
      return;
    }

    dom.boardForkPanel.classList.remove('hidden');
    const left = pendingMove.stepsRemaining;
    const originNode = BOARD_GRAPH[pendingMove.currentNodeId];
    dom.boardForkStepsLabel.textContent = `Falta${left === 1 ? '' : 'm'} ${left} ${left === 1 ? 'passo' : 'passos'} (Casa ${originNode.id + 1}) — escolhe o caminho:`;

    const labels = originNode.forkLabels || ['Caminho A', 'Caminho B'];
    const btns = [dom.btnForkChoiceA, dom.btnForkChoiceB];
    const accents = ['#38bdf8', '#fbbf24'];
    const tagClasses = ['tag-a', 'tag-b'];
    const letters = ['A', 'B'];

    pendingMove.forkOptions.forEach((optNodeId, idx) => {
      if (!btns[idx]) return;
      const sim = simulateBranchDestination(optNodeId, left, originNode.id);
      const firstCat = CATEGORIES[sim.firstNode.cat];
      const finalCat = CATEGORIES[sim.finalNode.cat];
      const previewTxt = left === 1
        ? `Pousa já na Casa ${sim.firstNode.id + 1} (${firstCat.colorName}${sim.firstNode.special ? ' ★' : ''})`
        : sim.hitsAnotherFork
          ? `Segue por ${firstCat.colorName} até nova bifurcação (Casa ${sim.finalNode.id + 1})`
          : `Segue por ${firstCat.colorName} → pousa na Casa ${sim.finalNode.id + 1} (${finalCat.colorName}${sim.finalNode.special ? ' ★' : ''})`;

      btns[idx].style.setProperty('--fork-accent', accents[idx]);
      btns[idx].style.setProperty('--fork-cat', firstCat.color);
      btns[idx].innerHTML = `
        <div class="fork-choice-top">
          <span class="fork-choice-tag ${tagClasses[idx]}">Caminho ${letters[idx]} · ${labels[idx]}</span>
          <span class="fork-choice-cat-icon">${mapIconSvg(firstCat.id, 14)}</span>
        </div>
        <span class="fork-choice-title">Casa ${sim.firstNode.id + 1} — ${firstCat.shortName}${sim.firstNode.special ? ' ★' : ''}</span>
        <span class="fork-choice-preview">${previewTxt}</span>
      `;
    });
  }

  function renderBoard() {
    const g = state.game;
    const rules = getActiveRules();
    if (!g || !rules.boardMode) {
      dom.boardSection.classList.add('hidden');
      return;
    }

    dom.boardSection.classList.remove('hidden');
    ensureBoardDefs();
    renderBoardBackdrop();
    const pm = g.pendingMove || null;

    const activeTeam = g.teams[g.currentTeamIndex];
    const activeIsFinalist = activeTeam ? hasAllDiscs(activeTeam) : false;
    const activeNodeId = activeTeam && !activeIsFinalist ? activeTeam.position : -1;

    // 1. Estradas & Casas
    renderBoardGraphEdges(pm);
    renderBoardGraphNodes(pm, activeNodeId);

    // 2. Agrupamento para órbita dos peões
    const groups = new Map();
    let anyFinalist = false;
    g.teams.forEach((team, idx) => {
      const isFinalist = hasAllDiscs(team);
      if (isFinalist) anyFinalist = true;
      const key = isFinalist ? 'center' : String(team.position);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(idx);
    });

    // 3. Medalhão da Fase Final + legenda de estado
    if (activeIsFinalist) {
      dom.boardStatusCaption.textContent = `${activeTeam.name} chegou à Fase Final (Desafio Final)!`;
    } else if (activeTeam) {
      const activeNode = BOARD_GRAPH[activeTeam.position] || BOARD_GRAPH[0];
      const tileCat = CATEGORIES[activeNode.cat];
      if (pm && pm.awaitingFork) {
        dom.boardStatusCaption.textContent = `Bifurcação! ${activeTeam.name} escolhe o Caminho A ou B (${pm.stepsRemaining} ${pm.stepsRemaining === 1 ? 'passo' : 'passos'}).`;
      } else if (!isRollingDice && !pm) {
        dom.boardStatusCaption.textContent = `${activeTeam.name} está na Casa ${activeNode.id + 1} (${tileCat.colorName}).`;
      }
    }
    renderBoardCenterMedallion(anyFinalist);

    // 4. Peões (reutilizados para transição suave)
    if (dom.boardPawnsSvgLayer.children.length !== g.teams.length) {
      dom.boardPawnsSvgLayer.innerHTML = '';
      g.teams.forEach((team, idx) => {
        const pg = svgEl('g', { class: 'svg-pawn-group', 'data-team-index': String(idx) });
        pg.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 12, class: 'svg-pawn-halo' }));
        pg.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 9, class: 'svg-pawn-circle' }));
        pg.appendChild(svgEl('text', { x: 0, y: 0.5, class: 'svg-pawn-text' }));
        dom.boardPawnsSvgLayer.appendChild(pg);
      });
    }

    g.teams.forEach((team, idx) => {
      const pg = dom.boardPawnsSvgLayer.querySelector(`[data-team-index="${idx}"]`);
      if (!pg) return;

      const isFinalist = hasAllDiscs(team);
      const key = isFinalist ? 'center' : String(team.position);
      const group = groups.get(key) || [idx];
      const slot = group.indexOf(idx);
      const node = BOARD_GRAPH[team.position] || BOARD_GRAPH[0];
      const coords = isFinalist ? BOARD_HUB : node;
      const baseR = isFinalist ? BOARD_HUB.r : getNodeRadius(node);
      const orbit = computePawnOrbit(slot, Math.max(group.length, isFinalist ? 2 : 1), baseR);
      const isActive = idx === g.currentTeamIndex;
      const px = coords.x + orbit.dx;
      const py = coords.y + orbit.dy;
      const pr = isActive ? orbit.r + 0.8 : orbit.r;

      pg.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      pg.setAttribute('data-pos-x', px.toFixed(1));
      pg.setAttribute('data-pos-y', py.toFixed(1));
      pg.classList.toggle('is-active', isActive);

      const halo = pg.querySelector('.svg-pawn-halo');
      const circ = pg.querySelector('.svg-pawn-circle');
      const txt = pg.querySelector('.svg-pawn-text');
      halo.style.display = isActive ? '' : 'none';
      halo.setAttribute('stroke', team.color);
      halo.setAttribute('r', String(pr + 3.2));
      circ.setAttribute('fill', team.color);
      circ.setAttribute('r', String(pr));
      txt.setAttribute('font-size', String(Math.max(6.5, pr * 0.82).toFixed(1)));
      txt.textContent = getTeamInitials(team, idx);

      if (isActive && dom.boardPawnsSvgLayer.lastElementChild !== pg) {
        dom.boardPawnsSvgLayer.appendChild(pg);
      }
    });

    // 5. Painel de Bifurcação & Legenda
    renderForkChoicePanel(pm);

    dom.boardPawnsLegend.innerHTML = '';
    g.teams.forEach((team, idx) => {
      const chip = document.createElement('span');
      chip.className = `pawn-legend-chip ${idx === g.currentTeamIndex ? 'is-active' : ''}`;
      const locLabel = hasAllDiscs(team)
        ? `${mapIconSvg('trophy', 12, 'legend-icon')} Final`
        : `Casa ${team.position + 1}`;
      chip.innerHTML = `
        <span class="pawn-mini-badge" style="background:${team.color}">${escapeHtml(getTeamInitials(team, idx))}</span>
        <span>${escapeHtml(team.name)}</span>
        <span class="muted">· ${locLabel}</span>
      `;
      dom.boardPawnsLegend.appendChild(chip);
    });
  }

  function forkPromptHtml(nodeId, steps) {
    const stepsTxt = steps === 1 ? '1 passo restante' : `${steps} passos restantes`;
    return `${mapIconSvg('fork', 14, 'inline-map-icon')} <strong>Bifurcação na Casa ${nodeId + 1}!</strong> Escolhe o Caminho A ou B no mapa (${stepsTxt}).`;
  }

  function continuePendingBoardMove() {
    const g = state.game;
    if (!g || !g.pendingMove) {
      isRollingDice = false;
      dom.btnRollDice.disabled = false;
      return;
    }

    const pm = g.pendingMove;
    const team = g.teams[pm.teamIndex];
    if (!team) {
      g.pendingMove = null;
      saveState();
      isRollingDice = false;
      dom.btnRollDice.disabled = false;
      return;
    }

    // Salvaguarda anti-loop: nunca mais passos do que o dado (+ margem) num lançamento
    pm.stepGuard = Number(pm.stepGuard) || 0;
    if (pm.stepGuard > (Number(pm.diceRoll) || 6) + 2) pm.stepsRemaining = 0;

    // Chegou ao destino final!
    if (pm.stepsRemaining <= 0) {
      const landedNode = BOARD_GRAPH[team.position] || BOARD_GRAPH[0];
      const cat = CATEGORIES[landedNode.cat];
      const specialTxt = landedNode.special ? ' ★' : '';
      const card = drawCardFromCategory(landedNode.cat);

      highlightedTileIndex = landedNode.id;
      g.pendingMove = null;
      g.committedRoll = {
        catId: landedNode.cat,
        card,
        sourceLabel: `Casa ${landedNode.id + 1}${specialTxt}`
      };
      saveState();
      renderBoard();

      dom.diceResultText.innerHTML = `🎲 Saiu <strong>${pm.diceRoll}</strong> → Casa ${landedNode.id + 1}${specialTxt}: <strong>${cat.colorName} (${cat.name})</strong>!`;
      dom.boardStatusCaption.textContent = `Parou na Casa ${landedNode.id + 1}${specialTxt} — ${cat.name}!`;
      playSuccessSound();
      vibrateDevice([60, 40, 80]);

      setTimeout(() => {
        isRollingDice = false;
        dom.btnRollDice.disabled = false;
        commitPendingRollToCard();
      }, 650);
      return;
    }

    const currentNode = BOARD_GRAPH[team.position] || BOARD_GRAPH[0];
    const exits = getNodeExits(currentNode);

    // Bifurcação! Pausa o movimento ANTES de gastar o passo e pede escolha à equipa
    if (exits.length > 1) {
      pm.currentNodeId = currentNode.id;
      pm.awaitingFork = true;
      pm.forkOptions = exits.slice(0, 2);
      isRollingDice = false;
      dom.btnRollDice.disabled = true;
      dom.diceResultText.innerHTML = forkPromptHtml(currentNode.id, pm.stepsRemaining);
      saveState();
      playTone(587.33, 0.12, 0, 'triangle', 0.14);
      vibrateDevice(70);
      renderBoard();
      return;
    }

    // Caminho único -> avança 1 passo (nunca volta à casa anterior nem fica na mesma)
    const nextId = getAutoStepTarget(currentNode, pm.prevNodeId);
    pm.prevNodeId = currentNode.id;
    team.position = nextId;
    pm.currentNodeId = nextId;
    pm.stepsRemaining = Math.max(0, pm.stepsRemaining - 1);
    pm.stepGuard += 1;
    highlightedTileIndex = nextId;
    saveState();

    const stepNode = BOARD_GRAPH[nextId];
    const stepCat = CATEGORIES[stepNode.cat];
    playTone(340 + (pm.diceRoll - pm.stepsRemaining) * 55, 0.06, 0, 'sine', 0.09);
    dom.boardStatusCaption.textContent = `${team.name} avança → Casa ${stepNode.id + 1} (${stepCat.colorName})...`;
    renderBoard();

    setTimeout(continuePendingBoardMove, 250);
  }

  function chooseForkBranch(branchIndex) {
    const g = state.game;
    if (!g || !g.pendingMove || !g.pendingMove.awaitingFork) return;
    const pm = g.pendingMove;
    const nextId = pm.forkOptions[branchIndex];
    if (typeof nextId !== 'number' || !BOARD_GRAPH[nextId]) return;

    const team = g.teams[pm.teamIndex];
    pm.prevNodeId = team.position;
    team.position = nextId;
    pm.currentNodeId = nextId;
    pm.stepsRemaining = Math.max(0, pm.stepsRemaining - 1);
    pm.stepGuard = (Number(pm.stepGuard) || 0) + 1;
    pm.awaitingFork = false;
    pm.forkOptions = null;
    highlightedTileIndex = nextId;
    isRollingDice = true;
    dom.btnRollDice.disabled = true;
    saveState();

    playTone(523.25, 0.08, 0, 'sine', 0.12);
    renderBoard();

    setTimeout(continuePendingBoardMove, 260);
  }

  function resumePendingBoardMoveAfterReload() {
    const g = state.game;
    if (!g || !g.pendingMove) return;
    const pm = g.pendingMove;
    const team = g.teams[pm.teamIndex];
    if (!team) {
      g.pendingMove = null;
      saveState();
      return;
    }
    setDieFace(pm.diceRoll);

    // Revalida a bifurcação guardada contra o mapa atual
    if (pm.awaitingFork) {
      const node = BOARD_GRAPH[team.position] || BOARD_GRAPH[0];
      const exits = getNodeExits(node);
      if (exits.length > 1) {
        pm.currentNodeId = node.id;
        pm.forkOptions = exits.slice(0, 2);
      } else {
        pm.awaitingFork = false;
        pm.forkOptions = null;
      }
      saveState();
    }

    if (pm.awaitingFork) {
      dom.btnRollDice.disabled = true;
      dom.diceResultText.innerHTML = forkPromptHtml(pm.currentNodeId, pm.stepsRemaining);
      renderBoard();
    } else {
      isRollingDice = true;
      dom.btnRollDice.disabled = true;
      renderBoard();
      setTimeout(continuePendingBoardMove, 320);
    }
  }

  /* ------------------------------------------------------------------------
     Ecrã 2: Renderização do Jogo (Limpo & Anti-Batota)
     ------------------------------------------------------------------------ */
  function renderGameScreen() {
    const g = state.game;
    if (!g) {
      switchScreen('setup');
      renderSetupScreen();
      return;
    }

    if (g.phase === 'victory') {
      switchScreen('victory');
      renderVictoryScreen();
      return;
    }

    const rules = getActiveRules();
    const currentTeam = g.teams[g.currentTeamIndex];
    const currentPlayer = currentTeam.players[currentTeam.nextPlayerIndex % currentTeam.players.length];
    const discsEarned = countTeamDiscs(currentTeam);
    const totalReq = getTotalRequiredDiscs();
    const targetPerCat = getTargetPerCategory();
    const inFinal = hasAllDiscs(currentTeam);
    g.isFinalChallenge = inFinal;

    dom.turnBanner.style.setProperty('--team-color', currentTeam.color);
    dom.turnTeamDot.style.backgroundColor = currentTeam.color;
    dom.turnTeamDot.style.color = currentTeam.color;
    dom.turnTeamName.textContent = currentTeam.name;
    dom.turnDiscsCount.textContent = `${discsEarned} / ${totalReq} discos`;
    dom.turnFinalBadge.classList.toggle('hidden', !inFinal);
    if (dom.scoreboardGoalLabel) {
      dom.scoreboardGoalLabel.textContent = targetPerCat === 1
        ? 'Objetivo: reunir os 5 discos + Desafio Final'
        : `Objetivo: ${targetPerCat}× cada cor (${totalReq}) + Desafio Final`;
    }

    if (g.phase === 'card' && g.activeCategory === 'roxo') {
      dom.turnPlayerRole.textContent = 'Jogador que responde «SIM» ou «NÃO» (só este vê a carta):';
    } else if (g.phase === 'card' && g.activeCategory === 'azul') {
      dom.turnPlayerRole.textContent = 'Jogador que lê a pergunta:';
    } else if (g.phase === 'card' && g.activeCategory === 'verde') {
      dom.turnPlayerRole.textContent = 'Jogador que vai desenhar:';
    } else if (g.phase === 'card' && g.activeCategory === 'amarelo') {
      dom.turnPlayerRole.textContent = 'Jogador que faz a mímica:';
    } else if (g.phase === 'card' && g.activeCategory === 'rosa') {
      dom.turnPlayerRole.textContent = 'Jogador que descreve a palavra:';
    } else {
      dom.turnPlayerRole.textContent = 'Jogador desta ronda:';
    }
    dom.turnPlayerName.textContent = currentPlayer;

    if (rules.refereeMode) {
      dom.refereeActiveName.textContent = rules.refereeName || 'Árbitro';
      dom.refereeActiveBar.classList.remove('hidden');
    } else {
      dom.refereeActiveBar.classList.add('hidden');
    }

    renderScoreboard(dom.scoreboardList, g.teams, g.currentTeamIndex);

    if (g.phase === 'choose') {
      dom.phaseChoose.classList.remove('hidden');
      dom.phaseCard.classList.add('hidden');
      renderChoosePhase(currentTeam, inFinal);
    } else if (g.phase === 'card') {
      dom.phaseChoose.classList.add('hidden');
      dom.phaseCard.classList.remove('hidden');
      renderCardPhase();
    }
  }

  function renderScoreboard(container, teams, activeIndex) {
    container.innerHTML = '';
    teams.forEach((team, idx) => {
      const row = document.createElement('div');
      row.className = `score-row ${idx === activeIndex ? 'is-active' : ''}`;

      const teamInfo = document.createElement('div');
      teamInfo.className = 'score-team-info';

      const dot = document.createElement('span');
      dot.className = 'balance-dot';
      dot.style.background = team.color;

      const name = document.createElement('span');
      name.className = 'score-team-name';
      name.textContent = team.name;

      teamInfo.appendChild(dot);
      teamInfo.appendChild(name);

      if (hasAllDiscs(team)) {
        const crown = document.createElement('span');
        crown.className = 'score-final-tag';
        crown.title = 'Na Fase Final';
        crown.textContent = '🏆';
        teamInfo.appendChild(crown);
      }

      const discsWrap = document.createElement('div');
      discsWrap.className = 'discs-row';
      discsWrap.setAttribute('aria-label', `Discos de ${team.name}`);

      const targetPerCat = getTargetPerCategory();
      CATEGORY_ORDER.forEach((catId) => {
        const cat = CATEGORIES[catId];
        const count = Math.min(getTeamCategoryCount(team, catId), targetPerCat);
        const completed = count >= targetPerCat;
        const partial = !completed && count > 0;

        const disc = document.createElement('span');
        disc.className = `disc ${completed ? 'earned' : partial ? 'partial' : ''}`;
        disc.style.setProperty('--disc-color', cat.color);
        if (partial) {
          const pct = Math.round((count / targetPerCat) * 100);
          disc.style.setProperty('--disc-pct', `${pct}%`);
          disc.textContent = String(count);
        }
        disc.title = targetPerCat === 1
          ? `${cat.colorName} (${cat.shortName})${completed ? ' — Conquistado' : ''}`
          : `${cat.colorName} (${cat.shortName}): ${count}/${targetPerCat}`;
        discsWrap.appendChild(disc);
      });

      row.appendChild(teamInfo);
      row.appendChild(discsWrap);
      container.appendChild(row);
    });
  }

  function renderChoosePhase(currentTeam, inFinal) {
    const useBoard = Boolean(getActiveRules().boardMode);
    renderBoard();

    if (inFinal) {
      const targetPerCat = getTargetPerCategory();
      dom.finalChallengeNotice.classList.remove('hidden');
      dom.finalNoticeText.innerHTML = targetPerCat === 1
        ? `A equipa <strong>${escapeHtml(currentTeam.name)}</strong> reuniu os 5 discos! As <strong>outras equipas</strong> escolhem abaixo a categoria do Desafio Final.`
        : `A equipa <strong>${escapeHtml(currentTeam.name)}</strong> completou <strong>${targetPerCat}× todas as 5 cores</strong>! As <strong>outras equipas</strong> escolhem abaixo a categoria do Desafio Final.`;
      dom.diceSection.classList.add('hidden');
      dom.manualCategoryCard.classList.remove('hidden');
      dom.manualCategoryTitle.textContent = 'Categoria do Desafio Final';
      dom.manualCategorySubtitle.textContent = 'As equipas adversárias escolhem o desafio decisivo:';
      renderCategoryButtons();
      return;
    }

    dom.finalChallengeNotice.classList.add('hidden');
    dom.diceSection.classList.remove('hidden');

    if (useBoard) {
      dom.diceLegend.classList.add('hidden');
      dom.manualCategoryCard.classList.add('hidden');
      const pm = state.game.pendingMove;
      dom.btnRollDice.disabled = Boolean(isRollingDice || pm);
      if (!isRollingDice && !pm) {
        dom.diceResultText.innerHTML = `Lança o dado (1 a 6) para avançar no mapa. Nas <strong>bifurcações</strong> ${mapIconSvg('fork', 14, 'inline-map-icon')} escolhes o caminho!`;
      }
    } else {
      dom.btnRollDice.disabled = Boolean(isRollingDice);
      dom.diceLegend.classList.remove('hidden');
      dom.manualCategoryCard.classList.remove('hidden');
      dom.manualCategoryTitle.textContent = freeChoiceActive
        ? '⭐ Escolha Livre! Seleciona uma categoria:'
        : 'Ou escolhe a categoria manualmente';
      dom.manualCategorySubtitle.textContent = freeChoiceActive
        ? 'Aproveita para escolher uma cor que ainda falte à equipa!'
        : 'Útil para jogar com tabuleiro físico ou escolher diretamente.';
      if (!freeChoiceActive && !isRollingDice) {
        dom.diceResultText.innerHTML = 'Lança o dado (1 a 6) para sortear a categoria. O <strong>6</strong> dá escolha livre!';
      }
      renderCategoryButtons();
    }
  }

  function renderCategoryButtons() {
    const g = state.game;
    if (!g) return;
    const currentTeam = g.teams[g.currentTeamIndex];
    const inFinal = hasAllDiscs(currentTeam);

    const targetPerCat = getTargetPerCategory();
    dom.categoryButtons.innerHTML = '';
    CATEGORY_ORDER.forEach((catId) => {
      const cat = CATEGORIES[catId];
      const count = Math.min(getTeamCategoryCount(currentTeam, catId), targetPerCat);
      const completed = count >= targetPerCat;
      const partial = !completed && count > 0;
      const pool = getFilteredCardsForCategory(catId);
      const validKeys = new Set(pool.map((c) => c._key));
      const remaining = Array.isArray(state.deckQueues[catId])
        ? state.deckQueues[catId].filter((key) => validKeys.has(key)).length
        : 0;
      const total = pool.length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-btn ${freeChoiceActive || inFinal ? 'highlight-free' : ''}`;
      btn.style.setProperty('--btn-cat', cat.color);

      let statusHtml = '';
      if (inFinal) {
        statusHtml = `<span class="cat-btn-status missing">🏆 Final</span>`;
      } else if (completed) {
        statusHtml = targetPerCat === 1
          ? `<span class="cat-btn-status owned">✓ Já tem</span>`
          : `<span class="cat-btn-status owned">✓ ${count}/${targetPerCat}</span>`;
      } else if (partial) {
        statusHtml = `<span class="cat-btn-status partial">${count}/${targetPerCat}</span>`;
      } else {
        statusHtml = targetPerCat === 1
          ? `<span class="cat-btn-status missing">Falta</span>`
          : `<span class="cat-btn-status missing">0/${targetPerCat}</span>`;
      }

      btn.innerHTML = `
        <div class="cat-btn-left">
          <span class="cat-btn-icon" aria-hidden="true">${mapIconSvg(cat.id, 20)}</span>
          <div>
            <span class="cat-btn-title">${cat.colorName} — ${cat.name}</span>
            <span class="cat-btn-sub">${remaining > 0 ? remaining : total} cartas por sair no baralho</span>
          </div>
        </div>
        ${statusHtml}
      `;

      btn.addEventListener('click', () => {
        if (isRollingDice) return;
        const sourceLabel = inFinal
          ? 'Desafio Final'
          : freeChoiceActive
            ? '🎲 Dado 6 (Livre)'
            : 'Escolha Manual';
        openCategoryCard(catId, sourceLabel);
      });

      dom.categoryButtons.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     Dado Digital (1 a 6) — Com Commit Anti-Batota
     ------------------------------------------------------------------------ */
  function handleRollDice() {
    if (isRollingDice || !state.game || state.game.phase !== 'choose' || state.game.pendingMove) return;

    getAudioContext();
    isRollingDice = true;
    freeChoiceActive = false;
    dom.btnRollDice.disabled = true;
    dom.digitalDie.classList.add('rolling');
    dom.diceResultText.textContent = 'A lançar o dado...';

    let ticks = 0;
    const maxTicks = 9;

    const rollInterval = setInterval(() => {
      ticks++;
      const previewFace = Math.floor(Math.random() * 6) + 1;
      setDieFace(previewFace);
      playTone(260 + previewFace * 45, 0.04, 0, 'sine', 0.05);

      if (ticks >= maxTicks) {
        clearInterval(rollInterval);
        const finalNumber = Math.floor(Math.random() * 6) + 1;
        setDieFace(finalNumber);
        dom.digitalDie.classList.remove('rolling');

        const rules = getActiveRules();

        if (rules.boardMode) {
          // MODO MAPA COM BIFURCAÇÕES: persiste imediatamente o lançamento em pendingMove
          const teamIdx = state.game.currentTeamIndex;
          const team = state.game.teams[teamIdx];
          state.game.pendingMove = {
            teamIndex: teamIdx,
            diceRoll: finalNumber,
            currentNodeId: team.position,
            stepsRemaining: finalNumber,
            awaitingFork: false,
            forkOptions: null,
            prevNodeId: null,
            stepGuard: 0
          };
          saveState();

          dom.diceResultText.innerHTML = `🎲 Saiu <strong>${finalNumber}</strong>! A avançar no mapa...`;
          vibrateDevice(55);
          continuePendingBoardMove();
          return;
        }

        // MODO SEM TABULEIRO
        const mapped = DICE_MAP[finalNumber];
        if (mapped === 'livre') {
          isRollingDice = false;
          freeChoiceActive = true;
          dom.btnRollDice.disabled = false;
          dom.diceResultText.innerHTML = '⭐ <strong>Saiu 6 — Escolha Livre!</strong> Toca numa categoria abaixo.';
          playSuccessSound();
          vibrateDevice([70, 50, 90]);
          renderChoosePhase(state.game.teams[state.game.currentTeamIndex], false);
        } else {
          const cat = CATEGORIES[mapped];
          const committedCard = drawCardFromCategory(mapped);
          state.game.committedRoll = {
            catId: mapped,
            card: committedCard,
            sourceLabel: `🎲 Dado: ${finalNumber}`
          };
          saveState();

          dom.diceResultText.innerHTML = `🎲 Saiu <strong>${finalNumber} — ${cat.name}</strong>! A abrir carta...`;
          playTone(587.33, 0.14, 0, 'triangle', 0.14);
          vibrateDevice(60);

          setTimeout(() => {
            isRollingDice = false;
            dom.btnRollDice.disabled = false;
            commitPendingRollToCard();
          }, 620);
        }
      }
    }, 75);
  }

  function commitPendingRollToCard() {
    if (!state.game || !state.game.committedRoll) return;
    const { catId, card, sourceLabel } = state.game.committedRoll;
    state.game.committedRoll = null;
    openCategoryCard(catId, sourceLabel, card);
  }

  function setDieFace(num) {
    dom.digitalDie.className = `die face-${num}${isRollingDice ? ' rolling' : ''}`;
    dom.digitalDie.setAttribute('aria-label', `Dado no número ${num}`);
  }

  /* ------------------------------------------------------------------------
     Cortina Deslizante de Privacidade (Desliza para cima -> Lê -> Solta)
     ------------------------------------------------------------------------ */
  function closePeekCurtain(instant = false) {
    peekState.dragging = false;
    peekState.pointerId = null;
    peekState.didRevealThisDrag = false;
    peekState.keyboardOpen = false;

    if (!dom.cardPeekCurtain || !dom.cardPeekViewport) return;

    if (instant) {
      dom.cardPeekCurtain.classList.add('is-dragging');
      dom.cardPeekCurtain.style.transform = 'translateY(0px)';
      // Força reflow para garantir fecho instantâneo sem animação residual
      void dom.cardPeekCurtain.offsetHeight;
      dom.cardPeekCurtain.classList.remove('is-dragging');
    } else {
      dom.cardPeekCurtain.classList.remove('is-dragging');
      dom.cardPeekCurtain.style.transform = 'translateY(0px)';
    }

    dom.cardPeekViewport.classList.remove('is-peeking');
    dom.cardContent.setAttribute('aria-hidden', 'true');
  }

  function handleFirstPeekFinished() {
    if (!state.game || state.game.phase !== 'card') return;
    if (state.game.hasPeeked) return;
    state.game.hasPeeked = true;
    saveState();

    const rules = getActiveRules();
    if (rules.timerAutoStart && !timer.running && !timer.expired) {
      startTimer();
    } else {
      updateTimerUI();
    }
  }

  function initPeekCurtainGesture() {
    const curtain = dom.cardPeekCurtain;
    if (!curtain) return;

    curtain.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      hasUserInteracted = true;
      peekState.dragging = true;
      peekState.pointerId = e.pointerId;
      peekState.startY = e.clientY;
      peekState.maxLift = dom.cardPeekViewport.offsetHeight || 220;
      peekState.didRevealThisDrag = false;

      curtain.classList.add('is-dragging');
      try {
        curtain.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar se pointerCapture não suportado
      }
    });

    curtain.addEventListener('pointermove', (e) => {
      if (!peekState.dragging || e.pointerId !== peekState.pointerId) return;
      const deltaUp = peekState.startY - e.clientY;
      const lift = clamp(deltaUp, 0, peekState.maxLift);
      curtain.style.transform = `translateY(-${lift}px)`;

      if (lift >= 26) {
        dom.cardPeekViewport.classList.add('is-peeking');
        dom.cardContent.setAttribute('aria-hidden', 'false');
        peekState.didRevealThisDrag = true;
      } else {
        dom.cardPeekViewport.classList.remove('is-peeking');
        dom.cardContent.setAttribute('aria-hidden', 'true');
      }
    });

    const finishDrag = (e) => {
      if (!peekState.dragging || e.pointerId !== peekState.pointerId) return;
      try {
        curtain.releasePointerCapture(e.pointerId);
      } catch {
        // Ignorar
      }
      const wasRevealed = peekState.didRevealThisDrag;
      closePeekCurtain(false);
      if (wasRevealed) {
        handleFirstPeekFinished();
      }
    };

    curtain.addEventListener('pointerup', finishDrag);
    curtain.addEventListener('pointercancel', finishDrag);

    // Suporte de teclado (manter Espaço/Enter premido para espreitar, soltar para fechar)
    curtain.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (peekState.keyboardOpen) return;
      hasUserInteracted = true;
      peekState.keyboardOpen = true;
      const lift = dom.cardPeekViewport.offsetHeight || 220;
      curtain.style.transform = `translateY(-${lift}px)`;
      dom.cardPeekViewport.classList.add('is-peeking');
      dom.cardContent.setAttribute('aria-hidden', 'false');
    });

    const closeFromKeyboard = () => {
      if (!peekState.keyboardOpen) return;
      closePeekCurtain(false);
      handleFirstPeekFinished();
    };

    curtain.addEventListener('keyup', (e) => {
      if (e.key === ' ' || e.key === 'Enter') closeFromKeyboard();
    });
    curtain.addEventListener('blur', closeFromKeyboard);
  }

  /* ------------------------------------------------------------------------
     Fase da Carta Ativa
     ------------------------------------------------------------------------ */
  function openCategoryCard(catId, sourceLabel = '', preDrawnCard = null) {
    const card = preDrawnCard || drawCardFromCategory(catId);
    if (!card) {
      showToast('Erro ao carregar carta desta categoria.', 'warn');
      return;
    }

    const g = state.game;
    const rules = getActiveRules();
    g.phase = 'card';
    g.activeCategory = catId;
    g.activeCard = card;
    g.cardSource = sourceLabel;
    g.committedRoll = null;
    g.pendingMove = null;
    g.answerRevealed = false;
    g.hasPeeked = false;
    g.skipsUsedThisRound = 0;
    freeChoiceActive = false;

    closePeekCurtain(true);
    resetTimerTo(rules.timerDuration, true);
    saveState();
    renderGameScreen();
  }

  function renderCardPhase() {
    const g = state.game;
    const rules = getActiveRules();
    const cat = CATEGORIES[g.activeCategory];
    const card = g.activeCard;
    if (!cat || !card) return;

    const currentTeam = g.teams[g.currentTeamIndex];
    const currentPlayer = currentTeam.players[currentTeam.nextPlayerIndex % currentTeam.players.length];
    const refereeSuffix = rules.refereeMode ? ` ou ${rules.refereeName || 'Árbitro'}` : '';

    // Garante que a cortina está sempre fechada em repouso (sem spoilers)
    if (!peekState.dragging && !peekState.keyboardOpen) {
      closePeekCurtain(true);
    }

    dom.activeCard.style.setProperty('--active-cat', cat.color);
    dom.cardCatIcon.innerHTML = mapIconSvg(cat.id, 22);
    dom.cardCatName.textContent = `${cat.colorName.toUpperCase()} — ${cat.name.toUpperCase()}`;

    if (g.cardSource) {
      dom.cardSourceBadge.textContent = g.cardSource;
      dom.cardSourceBadge.classList.remove('hidden');
    } else {
      dom.cardSourceBadge.classList.add('hidden');
    }

    const pool = getFilteredCardsForCategory(cat.id);
    const validKeys = new Set(pool.map((c) => c._key));
    const total = pool.length;
    const remaining = (state.deckQueues[cat.id] || []).filter((key) => validKeys.has(key)).length;
    const drawnNum = Math.max(1, total - remaining);
    const themeMeta = card.tema ? formatThemeMeta(card.tema) : null;
    dom.cardDeckCounter.textContent = themeMeta
      ? `Carta ${drawnNum} de ${total} · ${themeMeta.icon} ${themeMeta.label}`
      : `Carta ${drawnNum} de ${total} do baralho`;

    dom.cardFinalBanner.classList.toggle('hidden', !g.isFinalChallenge);
    dom.cardRuleBox.textContent = cat.rule;

    // Anti-batota + 1 Skip gratuito por ronda (ilimitado apenas se allowSwapCard estiver ativo)
    dom.btnCancelCard.classList.toggle('hidden', !rules.allowUndoCard);
    dom.cardMetaActions.classList.remove('hidden');
    const skipsUsed = Number(g.skipsUsedThisRound) || 0;
    if (rules.allowSwapCard) {
      dom.btnDrawAnother.disabled = false;
      dom.btnDrawAnother.textContent = '🔀 Tirar outra carta desta categoria';
    } else if (skipsUsed < 1) {
      dom.btnDrawAnother.disabled = false;
      dom.btnDrawAnother.textContent = '⏭ Skip (1/1 disponível nesta ronda)';
    } else {
      dom.btnDrawAnother.disabled = true;
      dom.btnDrawAnother.textContent = '⏭ Skip usado nesta ronda (0/1)';
    }
    dom.btnTimerReset.classList.toggle('hidden', !rules.allowResetTimer);
    dom.timerControls.classList.toggle('single-btn', !rules.allowResetTimer);

    // Mensagem personalizada na cortina: em TODAS as 5 categorias só 1 jogador vê a carta!
    dom.curtainViewerName.classList.remove('is-warning');
    if (cat.id === 'roxo') {
      dom.curtainViewerName.textContent = `Só ${currentPlayer}${refereeSuffix} pode ver`;
      dom.curtainViewerSub.textContent = `Passa o telemóvel a ${currentPlayer} para ver a palavra secreta. Depois responde apenas «SIM» ou «NÃO» à equipa!`;
    } else if (cat.id === 'azul') {
      dom.curtainViewerName.textContent = `Só ${currentPlayer}${refereeSuffix} pode ler`;
      dom.curtainViewerSub.textContent = g.answerRevealed
        ? `Desliza para cima para confirmar a resposta correta.`
        : `Passa o telemóvel a ${currentPlayer} para ler a pergunta em voz alta.`;
    } else if (cat.id === 'verde') {
      dom.curtainViewerName.textContent = `Só ${currentPlayer}${refereeSuffix} pode ver`;
      dom.curtainViewerSub.textContent = `Passa o telemóvel a ${currentPlayer} para ver o que vai desenhar.`;
    } else if (cat.id === 'amarelo') {
      dom.curtainViewerName.textContent = `Só ${currentPlayer}${refereeSuffix} pode ver`;
      dom.curtainViewerSub.textContent = `Passa o telemóvel a ${currentPlayer} para ver a mímica a representar.`;
    } else {
      dom.curtainViewerName.textContent = `Só ${currentPlayer}${refereeSuffix} pode ver`;
      dom.curtainViewerSub.textContent = `Passa o telemóvel a ${currentPlayer} para ver a palavra e as proibidas.`;
    }

    // Botão sem spoiler para incluir/ocultar a resposta na categoria Azul
    dom.azulAnswerControl.classList.toggle('hidden', cat.id !== 'azul');
    if (cat.id === 'azul') {
      dom.btnToggleAzulAnswer.textContent = g.answerRevealed
        ? '🙈 Ocultar Resposta (ao deslizar)'
        : '👁 Ver Resposta (ao deslizar)';
    }

    // Conteúdo secreto por baixo da cortina
    dom.cardContent.innerHTML = '';

    if (cat.id === 'verde' || cat.id === 'amarelo') {
      const wordEl = document.createElement('div');
      wordEl.className = 'card-main-word';
      wordEl.textContent = card.palavra;
      dom.cardContent.appendChild(wordEl);
    } else if (cat.id === 'azul') {
      const qEl = document.createElement('div');
      qEl.className = 'card-question-text';
      qEl.textContent = card.pergunta;
      dom.cardContent.appendChild(qEl);

      if (g.answerRevealed) {
        const ansBox = document.createElement('div');
        ansBox.className = 'answer-box';
        ansBox.innerHTML = `
          <span class="answer-label">Resposta Correta</span>
          <div class="answer-value">${escapeHtml(card.resposta)}</div>
        `;
        dom.cardContent.appendChild(ansBox);
      } else {
        const hintAns = document.createElement('p');
        hintAns.className = 'roxo-tip';
        hintAns.textContent = 'Resposta oculta. Carrega em «Ver Resposta» em baixo quando quiseres confirmar.';
        dom.cardContent.appendChild(hintAns);
      }
    } else if (cat.id === 'rosa') {
      const wordEl = document.createElement('div');
      wordEl.className = 'card-main-word';
      wordEl.textContent = card.palavra;
      dom.cardContent.appendChild(wordEl);

      const wrap = document.createElement('div');
      wrap.className = 'forbidden-wrap';
      wrap.innerHTML = `
        <span class="forbidden-title">🚫 Palavras Proibidas</span>
        <div class="forbidden-grid">
          ${card.proibidas.map((w) => `<div class="forbidden-chip">${escapeHtml(w)}</div>`).join('')}
        </div>
      `;
      dom.cardContent.appendChild(wrap);
    } else if (cat.id === 'roxo') {
      const hint = document.createElement('span');
      hint.className = 'hint-pill';
      hint.textContent = `Dica: ${card.dica_categoria}`;
      dom.cardContent.appendChild(hint);

      const wordEl = document.createElement('div');
      wordEl.className = 'card-main-word';
      wordEl.textContent = card.palavra;
      dom.cardContent.appendChild(wordEl);

      const tip = document.createElement('p');
      tip.className = 'roxo-tip';
      tip.textContent = 'Solta para esconder e responde apenas «SIM» ou «NÃO» às perguntas da equipa!';
      dom.cardContent.appendChild(tip);
    }

    dom.timerDurationBadge.textContent = rules.speechCountdown
      ? `${rules.timerDuration}s · 🔊 5–1 EN`
      : `${rules.timerDuration}s`;

    updateTimerUI();
  }

  /* ------------------------------------------------------------------------
     Cronómetro com Marcos (50%, 10s, 5-4-3-2-1 EN) & Persistência Anti-Refresh
     ------------------------------------------------------------------------ */
  function syncTimerStateToGame() {
    if (!state.game) return;
    state.game.timerState = {
      duration: timer.duration,
      remainingMs: timer.remainingMs,
      running: timer.running,
      endTime: timer.endTime,
      expired: timer.expired,
      cues: {
        half: Boolean(timer.cues.half),
        ten: Boolean(timer.cues.ten),
        countdown: [...timer.cues.countdown]
      },
      lastCueText: timer.lastCueText,
      lastCueKey: timer.lastCueKey,
      lastCountdownMode: timer.lastCountdownMode
    };
    saveState();
  }

  function resetTimerTo(seconds, persistToGame = true) {
    stopTimerInterval();
    cancelSpeech();
    timer.duration = seconds;
    timer.remainingMs = seconds * 1000;
    timer.running = false;
    timer.endTime = 0;
    timer.expired = false;
    timer.cues = { half: false, ten: false, countdown: [] };
    timer.lastCueText = '';
    timer.lastCueKey = '';
    timer.lastCountdownMode = '';
    if (persistToGame && state.game && state.game.phase === 'card') {
      syncTimerStateToGame();
    }
    updateTimerUI();
  }

  function restoreTimerFromGameState() {
    const rules = getActiveRules();
    const saved = state.game && state.game.timerState;
    if (!saved) {
      resetTimerTo(rules.timerDuration, true);
      return;
    }

    stopTimerInterval();
    timer.duration = Number(saved.duration) || rules.timerDuration;
    timer.cues = {
      half: Boolean(saved.cues && saved.cues.half),
      ten: Boolean(saved.cues && saved.cues.ten),
      countdown: Array.isArray(saved.cues && saved.cues.countdown) ? [...saved.cues.countdown] : []
    };
    timer.lastCueText = saved.lastCueText || '';
    timer.lastCueKey = saved.lastCueKey || '';
    timer.lastCountdownMode = saved.lastCountdownMode || '';

    if (saved.expired) {
      timer.remainingMs = 0;
      timer.running = false;
      timer.endTime = 0;
      timer.expired = true;
      updateTimerUI();
      return;
    }

    if (saved.running && saved.endTime) {
      const left = saved.endTime - Date.now();
      if (left <= 0) {
        timer.remainingMs = 0;
        timer.running = false;
        timer.endTime = 0;
        timer.expired = true;
        syncTimerStateToGame();
        updateTimerUI();
        return;
      }

      // Marca marcos já ultrapassados durante o refresh para não dispararem todos em simultâneo
      const halfwayMs = (timer.duration * 1000) / 2;
      if (left <= halfwayMs) timer.cues.half = true;
      if (left <= 10000) timer.cues.ten = true;
      const secNow = Math.ceil(left / 1000);
      for (let s = 5; s >= 1; s--) {
        if (secNow < s && !timer.cues.countdown.includes(s)) {
          timer.cues.countdown.push(s);
        }
      }

      timer.remainingMs = left;
      timer.running = true;
      timer.endTime = saved.endTime;
      timer.expired = false;
      timer.intervalId = setInterval(tickTimer, 100);
      syncTimerStateToGame();
      updateTimerUI();
      return;
    }

    // Estava parado/pausado -> restaura exatamente o tempo restante guardado
    timer.remainingMs = clamp(Number(saved.remainingMs) || timer.duration * 1000, 0, timer.duration * 1000);
    timer.running = false;
    timer.endTime = 0;
    timer.expired = timer.remainingMs <= 0;
    updateTimerUI();
  }

  function stopTimerInterval() {
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
  }

  function startTimer() {
    const rules = getActiveRules();
    if (timer.expired && !rules.allowResetTimer) {
      return;
    }
    if (timer.expired || timer.remainingMs <= 0) {
      resetTimerTo(timer.duration, false);
    }
    timer.running = true;
    timer.expired = false;
    timer.endTime = Date.now() + timer.remainingMs;
    stopTimerInterval();
    timer.intervalId = setInterval(tickTimer, 100);
    syncTimerStateToGame();
    updateTimerUI();
  }

  function pauseTimer() {
    if (!timer.running) return;
    timer.remainingMs = Math.max(0, timer.endTime - Date.now());
    timer.running = false;
    timer.endTime = 0;
    stopTimerInterval();
    cancelSpeech();
    syncTimerStateToGame();
    updateTimerUI();
  }

  function toggleTimer() {
    getAudioContext();
    if (timer.running) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  function evaluateTimerAudioCues() {
    const leftMs = timer.remainingMs;
    const totalMs = timer.duration * 1000;
    const halfwayMs = totalMs / 2;
    const secLeft = Math.ceil(leftMs / 1000);
    let cueChanged = false;

    // 1. Aviso aos 50% do tempo
    if (!timer.cues.half && leftMs <= halfwayMs && leftMs > 10000) {
      timer.cues.half = true;
      timer.lastCueKey = 'halfway';
      timer.lastCueText = '⏳ Metade do tempo';
      playHalfwaySound();
      cueChanged = true;
    }

    // 2. Aviso aos 10 segundos restantes
    if (!timer.cues.ten && timer.duration > 10 && leftMs <= 10000 && leftMs > 5000) {
      timer.cues.ten = true;
      timer.lastCueKey = '10s';
      timer.lastCueText = '⚠️ 10 segundos!';
      playTenSecondWarningSound();
      cueChanged = true;
    }

    // 3. Contagem decrescente 5–4–3–2–1 em inglês (com fallback)
    if (secLeft >= 1 && secLeft <= 5 && !timer.cues.countdown.includes(secLeft)) {
      timer.cues.countdown.push(secLeft);
      const mode = speakEnglishCountdown(secLeft);
      const word = COUNTDOWN_WORDS_EN[secLeft];
      timer.lastCueKey = `countdown-${secLeft}`;
      timer.lastCountdownMode = mode;
      timer.lastCueText = getActiveRules().speechCountdown ? `🔊 ${word}!` : `⏱ ${secLeft}s`;
      cueChanged = true;
    }

    if (cueChanged) {
      syncTimerStateToGame();
    }
  }

  function tickTimer() {
    if (!timer.running) return;
    const left = timer.endTime - Date.now();
    if (left <= 0) {
      timer.remainingMs = 0;
      timer.running = false;
      timer.endTime = 0;
      timer.expired = true;
      timer.lastCueKey = 'expired';
      timer.lastCueText = '⏰ Tempo esgotado!';
      stopTimerInterval();
      cancelSpeech();
      syncTimerStateToGame();
      updateTimerUI();
      onTimerExpired();
    } else {
      timer.remainingMs = left;
      evaluateTimerAudioCues();
      updateTimerUI();
    }
  }

  function onTimerExpired() {
    playTimerExpiredSound();
    vibrateDevice([260, 120, 260, 120, 420]);
    showToast('⏰ Tempo esgotado!', 'warn');
  }

  function updateTimerUI() {
    const rules = getActiveRules();
    const pct = timer.duration > 0 ? clamp((timer.remainingMs / (timer.duration * 1000)) * 100, 0, 100) : 0;
    const secLeft = Math.ceil(timer.remainingMs / 1000);

    dom.timerDisplay.textContent = formatSeconds(timer.remainingMs);
    dom.timerProgressBar.style.width = `${pct}%`;

    // Atributos de diagnóstico/estado dos avisos
    dom.timerCard.dataset.lastCue = timer.lastCueKey || '';
    dom.timerCard.dataset.countdownMode = timer.lastCountdownMode || '';

    if (timer.lastCueText) {
      dom.timerCueBadge.textContent = timer.lastCueText;
      dom.timerCueBadge.classList.remove('hidden');
    } else {
      dom.timerCueBadge.classList.add('hidden');
    }

    dom.timerCard.classList.remove('timer-warning', 'timer-danger', 'timer-expired');
    dom.btnTimerToggle.disabled = false;

    if (timer.expired) {
      dom.timerCard.classList.add('timer-expired');
      dom.timerStatusText.textContent = 'Esgotado';
      if (rules.allowResetTimer) {
        dom.btnTimerToggle.textContent = '▶ Recomeçar';
      } else {
        dom.btnTimerToggle.textContent = '⏰ Tempo Esgotado';
        dom.btnTimerToggle.disabled = true;
      }
    } else if (timer.running) {
      if (secLeft <= 5) dom.timerCard.classList.add('timer-danger');
      else if (secLeft <= 10) dom.timerCard.classList.add('timer-warning');
      dom.timerStatusText.textContent = 'A contar...';
      dom.btnTimerToggle.textContent = '⏸ Pausar';
    } else {
      const waitingFirstPeek =
        rules.timerAutoStart &&
        state.game &&
        state.game.phase === 'card' &&
        !state.game.hasPeeked &&
        timer.remainingMs >= timer.duration * 1000;
      dom.timerStatusText.textContent = waitingFirstPeek
        ? 'Arranca após leitura'
        : timer.remainingMs < timer.duration * 1000
          ? 'Em pausa'
          : 'Pronto';
      dom.btnTimerToggle.textContent = timer.remainingMs < timer.duration * 1000 ? '▶ Retomar' : '▶ Iniciar';
    }

    dom.timerExpiredAlert.classList.toggle('hidden', !timer.expired);
  }

  /* ------------------------------------------------------------------------
     Resolução de Ronda (Passagem Obrigatória de Turno)
     ------------------------------------------------------------------------ */
  function handleRoundHit() {
    const g = state.game;
    if (!g || g.phase !== 'card') return;

    stopTimerInterval();
    cancelSpeech();
    timer.running = false;
    updateTimerUI();

    const team = g.teams[g.currentTeamIndex];
    const catId = g.activeCategory;
    const cat = CATEGORIES[catId];

    if (g.isFinalChallenge) {
      g.winnerTeamIndex = g.currentTeamIndex;
      g.phase = 'victory';
      g.active = false;
      g.timerState = null;
      state.view = 'victory';
      saveState();

      const totalRequired = getTotalRequiredDiscs();
      const winnerTeam = g.teams[g.winnerTeamIndex];
      const rankedTeams = g.teams
        .map((t, idx) => ({
          name: t.name,
          color: t.color,
          points: countTeamDiscs(t),
          pointsLabel: idx === g.winnerTeamIndex
            ? `${countTeamDiscs(t)}/${totalRequired} discos + Final`
            : `${countTeamDiscs(t)}/${totalRequired} discos`,
          members: Array.isArray(t.players) ? t.players : [],
          memberDetails: Array.isArray(t.playerProfiles) ? t.playerProfiles : [],
          isWinner: idx === g.winnerTeamIndex
        }))
        .sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0) || b.points - a.points);

      recordGameHistory({
        gameId: 'party',
        gameName: 'Party Game',
        gameIcon: '🎲',
        winnerLabel: winnerTeam.name,
        winnerColor: winnerTeam.color,
        winnerPointsLabel: `${countTeamDiscs(winnerTeam)}/${totalRequired} discos`,
        summary: g.boardMode ? 'Modo Tabuleiro' : 'Modo Clássico',
        participants: rankedTeams
      });

      playVictoryFanfare();
      vibrateDevice([120, 80, 120, 80, 350]);
      switchScreen('victory');
      renderVictoryScreen();
      return;
    }

    const targetPerCat = getTargetPerCategory();
    const prevCount = getTeamCategoryCount(team, catId);
    const alreadyCompleted = prevCount >= targetPerCat;
    const newCount = alreadyCompleted ? prevCount : prevCount + 1;
    team.discs[catId] = newCount;

    const reachedFinal = hasAllDiscs(team);
    const nextIdx = (g.currentTeamIndex + 1) % g.teams.length;
    const nextTeam = g.teams[nextIdx];

    playSuccessSound();
    vibrateDevice([80, 50, 120]);

    let message = '';
    if (reachedFinal) {
      message = targetPerCat === 1
        ? `🏆 ${team.name} reuniu os 5 discos (Fase Final no próximo turno)! Vez de ${nextTeam.name}.`
        : `🏆 ${team.name} completou ${targetPerCat}× todas as 5 cores (Fase Final no próximo turno)! Vez de ${nextTeam.name}.`;
    } else if (!alreadyCompleted) {
      if (targetPerCat === 1) {
        message = `🎉 Disco ${cat.colorName} para ${team.name}! Vez de ${nextTeam.name}.`;
      } else if (newCount >= targetPerCat) {
        message = `🎉 ${cat.colorName} completo (${newCount}/${targetPerCat}) para ${team.name}! Vez de ${nextTeam.name}.`;
      } else {
        message = `🎉 +1 ${cat.colorName} (${newCount}/${targetPerCat}) para ${team.name}! Vez de ${nextTeam.name}.`;
      }
    } else {
      message = `✅ Boa resposta de ${team.name} (${cat.colorName} já completo)! Vez de ${nextTeam.name}.`;
    }

    showToast(message, 'success');
    completeRoundPassToNextTeam();
  }

  function handleRoundMiss() {
    const g = state.game;
    if (!g || g.phase !== 'card') return;

    stopTimerInterval();
    cancelSpeech();
    timer.running = false;

    const nextIdx = (g.currentTeamIndex + 1) % g.teams.length;
    const nextTeam = g.teams[nextIdx];
    showToast(`➡ Turno passado para ${nextTeam.name}`, 'info');
    completeRoundPassToNextTeam();
  }

  function completeRoundPassToNextTeam() {
    const g = state.game;
    if (!g) return;

    const team = g.teams[g.currentTeamIndex];
    if (team.players.length > 0) {
      team.nextPlayerIndex = (team.nextPlayerIndex + 1) % team.players.length;
    }

    g.currentTeamIndex = (g.currentTeamIndex + 1) % g.teams.length;
    g.phase = 'choose';
    g.activeCategory = null;
    g.activeCard = null;
    g.cardSource = '';
    g.committedRoll = null;
    g.pendingMove = null;
    g.answerRevealed = false;
    g.hasPeeked = false;
    g.skipsUsedThisRound = 0;
    g.timerState = null;
    freeChoiceActive = false;
    highlightedTileIndex = null;

    closePeekCurtain(true);

    resetTimerTo(getActiveRules().timerDuration, false);
    saveState();
    renderGameScreen();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Ecrã 3: Vitória & Confettis
     ------------------------------------------------------------------------ */
  function renderVictoryScreen() {
    const g = state.game;
    if (!g || g.winnerTeamIndex === null) return;

    const winner = g.teams[g.winnerTeamIndex];
    dom.victoryTeamName.textContent = winner.name;
    dom.victoryTeamName.style.color = winner.color;
    dom.victoryPlayersList.textContent = `Jogadores: ${winner.players.join(' • ')}`;

    renderScoreboard(dom.victoryScoreboard, g.teams, g.winnerTeamIndex);
    startConfetti();
  }

  function startConfetti() {
    stopConfetti();
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const colors = ['#16a34a', '#eab308', '#2563eb', '#ec4899', '#9333ea', '#fbbf24', '#ffffff'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: 2.2 + Math.random() * 3.2,
      vx: (Math.random() - 0.5) * 1.8,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 8
    }));

    const frame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.y += p.vy;
        p.x += p.vx;
        p.rot += p.vrot;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      confettiAnimId = requestAnimationFrame(frame);
    };

    confettiAnimId = requestAnimationFrame(frame);
  }

  function stopConfetti() {
    if (confettiAnimId) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }
    const ctx = dom.confettiCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
    }
  }

  /* ------------------------------------------------------------------------
     Modais & Sincronização de Preferências
     ------------------------------------------------------------------------ */
  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  function syncPillGroup(container, dataAttr, activeValue) {
    if (!container) return;
    const btns = container.querySelectorAll('.pill-btn');
    btns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset[dataAttr] === activeValue);
    });
  }

  function syncModalPreferencesUI() {
    syncPillGroup(dom.modalThemeOptions, 'theme', getEffectiveTheme());
    dom.toggleSound.checked = Boolean(state.prefs.sound);
    dom.toggleVibration.checked = Boolean(state.prefs.vibration);

    const showParty = currentHubArea === 'party' || currentHubArea === 'hub';
    const showEscala = currentHubArea === 'escala' || currentHubArea === 'hub';
    const showAvalon = currentHubArea === 'avalon' || currentHubArea === 'hub';
    const showImpostor = currentHubArea === 'impostor' || currentHubArea === 'hub';
    const showDuelos = currentHubArea === 'duelos' || currentHubArea === 'hub';
    const showCadeia5s = currentHubArea === 'cadeia5s' || currentHubArea === 'hub';
    dom.modalRulesPartySection.classList.toggle('hidden', !showParty);
    dom.modalRulesEscalaSection.classList.toggle('hidden', !showEscala);
    dom.modalRulesAvalonSection.classList.toggle('hidden', !showAvalon);
    dom.modalRulesImpostorSection.classList.toggle('hidden', !showImpostor);
    if (dom.modalRulesDuelosSection) {
      dom.modalRulesDuelosSection.classList.toggle('hidden', !showDuelos);
    }
    if (dom.modalRulesCadeia5sSection) {
      dom.modalRulesCadeia5sSection.classList.toggle('hidden', !showCadeia5s);
    }

    const locked = currentHubArea === 'party' && isGameInProgress();
    dom.modalLockedRulesSummary.classList.toggle('hidden', !locked);
    dom.modalGameControls.classList.toggle('hidden', currentHubArea !== 'party' || state.view === 'setup');
    if (locked) {
      const r = getActiveRules();
      const themeSummary =
        !r.selectedThemes || r.selectedThemes.includes('all')
          ? '✨ Temas: Todos'
          : `🏷️ Temas: ${r.selectedThemes.map((k) => formatThemeMeta(k).label).join(', ')}`;
      const pills = [
        r.boardMode ? '🎲 Tabuleiro: Ativo' : '🎲 Tabuleiro: Off',
        `🎯 Meta: ${r.targetPerCategory || 1}× por cor`,
        themeSummary,
        `⏱ Tempo: ${r.timerDuration}s`,
        r.timerAutoStart ? '▶ Auto-início: On' : '▶ Auto-início: Off',
        r.speechCountdown ? '🔊 5–1 EN: On' : '🔇 5–1 EN: Off',
        !r.allowSwapCard && !r.allowUndoCard && !r.allowResetTimer
          ? '🛡️ Anti-Batota: Total'
          : `🛡️ Exceções: ${[
              r.allowSwapCard ? 'Trocar carta' : null,
              r.allowUndoCard ? 'Voltar' : null,
              r.allowResetTimer ? 'Reset timer' : null
            ]
              .filter(Boolean)
              .join(', ')}`
      ];
      dom.modalLockedRulesList.innerHTML = pills
        .map((txt) => `<span class="locked-summary-pill">${escapeHtml(txt)}</span>`)
        .join('');
    }

    if (escalaController && typeof escalaController.syncRulesModal === 'function') {
      escalaController.syncRulesModal(currentHubArea);
    }
    if (avalonController && typeof avalonController.syncRulesModal === 'function') {
      avalonController.syncRulesModal(currentHubArea);
    }
    if (impostorController && typeof impostorController.syncRulesModal === 'function') {
      impostorController.syncRulesModal(currentHubArea);
    }
    if (duelosController && typeof duelosController.syncRulesModal === 'function') {
      duelosController.syncRulesModal(currentHubArea);
    }
    if (cadeia5sController && typeof cadeia5sController.syncRulesModal === 'function') {
      cadeia5sController.syncRulesModal(currentHubArea);
    }
  }

  /* ------------------------------------------------------------------------
     PWA: Service Worker, beforeinstallprompt & Modo Offline
     ------------------------------------------------------------------------ */
  function initPWA() {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandalone) {
      dom.btnInstallApp.classList.add('hidden');
      dom.iosInstallHint.classList.add('hidden');
      if (dom.hubIosInstallHint) dom.hubIosInstallHint.classList.add('hidden');
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js')
          .catch((err) => console.warn('Service Worker não registado:', err));
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      dom.btnInstallApp.classList.remove('hidden');
      dom.btnInstallApp.classList.add('ready-pulse');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      dom.btnInstallApp.classList.add('hidden');
      dom.iosInstallHint.classList.add('hidden');
      if (dom.hubIosInstallHint) dom.hubIosInstallHint.classList.add('hidden');
      showToast('📲 Party Hub instalado com sucesso!', 'success');
    });

    const updateOnlineStatus = () => {
      dom.offlineIndicator.classList.toggle('hidden', navigator.onLine);
    };
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();

    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', () => {
          if (state.prefs.theme === null) applyTheme();
        });
      }
    }

    // Pré-aquecer lista de vozes TTS nos navegadores que carregam assincronamente
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // Ignorar
      }
    }
  }

  async function handleInstallClick() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        showToast('A instalar a aplicação...', 'success');
      }
      deferredInstallPrompt = null;
      dom.btnInstallApp.classList.remove('ready-pulse');
    } else {
      openModal(dom.modalInstall);
    }
  }

  /* ------------------------------------------------------------------------
     Associação de Eventos (Listeners)
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const markUserInteraction = () => {
      hasUserInteracted = true;
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
      window.addEventListener(ev, markUserInteraction, { once: true, passive: true });
    });

    // Hub Navigation
    dom.btnGoHub.addEventListener('click', requestGoToHub);
    dom.btnHubOpenParty.addEventListener('click', openPartyGameArea);
    dom.btnHubOpenEscala.addEventListener('click', openEscalaGameArea);
    dom.btnHubOpenAvalon.addEventListener('click', openAvalonGameArea);
    dom.btnHubOpenImpostor.addEventListener('click', openImpostorGameArea);
    if (dom.btnHubOpenDuelos) {
      dom.btnHubOpenDuelos.addEventListener('click', openDuelosGameArea);
    }
    if (dom.btnHubOpenCadeia5s) {
      dom.btnHubOpenCadeia5s.addEventListener('click', openCadeia5sGameArea);
    }
    dom.btnPartyVictoryHub.addEventListener('click', openHubScreen);
    dom.btnConfirmHubStay.addEventListener('click', () => closeModal(dom.modalConfirmHub));
    dom.btnConfirmHubLeave.addEventListener('click', () => {
      closeModal(dom.modalConfirmHub);
      openHubScreen();
    });

    dom.btnInstallApp.addEventListener('click', handleInstallClick);
    dom.btnOpenStats.addEventListener('click', openStatsScreen);
    dom.btnHubOpenStats.addEventListener('click', openStatsScreen);
    dom.btnStatsOpenHistory.addEventListener('click', openHistoryModal);
    dom.btnOpenHistory.addEventListener('click', openHistoryModal);
    dom.btnHubOpenHistory.addEventListener('click', openHistoryModal);
    dom.btnThemeToggle.addEventListener('click', toggleTheme);

    dom.formAddNickname.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = addNickname(dom.inputNewNickname.value);
      if (!res.ok) {
        dom.nicknameFormError.textContent = res.error;
        dom.nicknameFormError.classList.remove('hidden');
        return;
      }
      dom.nicknameFormError.classList.add('hidden');
      dom.inputNewNickname.value = '';
      renderStatsScreen();
      showToast(`🏷️ Nickname @${res.nickname.name} criado!`, 'success');
    });

    dom.formQuickNickname.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = addNickname(dom.inputQuickNickname.value);
      if (!res.ok) {
        dom.quickNicknameError.textContent = res.error;
        dom.quickNicknameError.classList.remove('hidden');
        return;
      }
      dom.quickNicknameError.classList.add('hidden');
      dom.inputQuickNickname.value = '';
      closeModal(dom.modalQuickNickname);
      const cb = quickNicknameCallback;
      quickNicknameCallback = null;
      showToast(`🏷️ Nickname @${res.nickname.name} criado e associado!`, 'success');
      if (typeof cb === 'function') cb(res.nickname);
    });

    dom.statsGameFilterPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || !btn.dataset.statsFilter) return;
      statsGameFilter = btn.dataset.statsFilter;
      renderStatsScreen();
    });
    dom.btnOpenRules.addEventListener('click', () => {
      syncModalPreferencesUI();
      openModal(dom.modalRules);
    });

    dom.historyFilterPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || !btn.dataset.historyFilter) return;
      historyFilter = btn.dataset.historyFilter;
      renderHistoryModal();
    });

    dom.btnHistoryClearAll.addEventListener('click', () => {
      dom.historyClearConfirm.classList.remove('hidden');
    });

    dom.btnHistoryCancelClear.addEventListener('click', () => {
      dom.historyClearConfirm.classList.add('hidden');
    });

    dom.btnHistoryConfirmClear.addEventListener('click', () => {
      clearAllHistory();
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = $(btn.dataset.closeModal);
        if (target) closeModal(target);
      });
    });

    [dom.modalRules, dom.modalInstall, dom.modalConfirmHub, dom.modalHistory, dom.modalQuickNickname].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    dom.modalThemeOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      setTheme(btn.dataset.theme);
    });

    // Retomar / Descartar jogo guardado
    dom.btnResumeGame.addEventListener('click', () => {
      if (!state.game) return;
      state.view = state.game.phase === 'victory' ? 'victory' : 'game';
      saveState();
      switchScreen(state.view);
      if (state.view === 'victory') {
        renderVictoryScreen();
      } else {
        if (state.game.phase === 'card') {
          restoreTimerFromGameState();
        }
        renderGameScreen();
      }
    });

    dom.btnDiscardGame.addEventListener('click', discardActiveGameToSetup);

    // Setup: Equipas
    dom.btnTeamsMinus.addEventListener('click', () => {
      state.setup.teamCount = clamp(state.setup.teamCount - 1, 2, 6);
      syncSetupArrays();
      saveState();
      renderSetupScreen();
    });

    dom.btnTeamsPlus.addEventListener('click', () => {
      state.setup.teamCount = clamp(state.setup.teamCount + 1, 2, 6);
      syncSetupArrays();
      saveState();
      renderSetupScreen();
    });

    // Setup: Jogadores
    dom.btnPlayersMinus.addEventListener('click', () => {
      state.setup.playerCount = clamp(state.setup.playerCount - 1, state.setup.teamCount, 30);
      syncSetupArrays();
      saveState();
      renderSetupScreen();
    });

    dom.btnPlayersPlus.addEventListener('click', () => {
      state.setup.playerCount = clamp(state.setup.playerCount + 1, state.setup.teamCount, 30);
      syncSetupArrays();
      saveState();
      renderSetupScreen();
    });

    // Distribuição
    dom.btnDistAuto.addEventListener('click', () => {
      state.setup.distributionMode = 'auto';
      syncSetupArrays();
      saveState();
      renderSetupScreen();
    });

    dom.btnDistManual.addEventListener('click', () => {
      state.setup.distributionMode = 'manual';
      saveState();
      renderSetupScreen();
    });

    dom.btnShufflePlayers.addEventListener('click', shufflePlayersDistribution);

    // Helper para impedir alteração de opções pré-jogo durante partida ativa
    const guardPreGameToggle = (checkboxEl, key) => {
      checkboxEl.addEventListener('change', (e) => {
        if (isGameInProgress()) {
          e.target.checked = Boolean(getActiveRules()[key]);
          showToast('🔒 As regras só podem ser alteradas antes de iniciar o jogo.', 'warn');
          return;
        }
        state.setup[key] = e.target.checked;
        if (key === 'refereeMode') {
          dom.refereeNameWrap.classList.toggle('hidden', !e.target.checked);
        }
        saveState();
      });
    };

    guardPreGameToggle(dom.toggleBoardMode, 'boardMode');
    guardPreGameToggle(dom.toggleTimerAutostart, 'timerAutoStart');
    guardPreGameToggle(dom.toggleSpeechCountdown, 'speechCountdown');
    guardPreGameToggle(dom.toggleReferee, 'refereeMode');
    guardPreGameToggle(dom.toggleAllowSwapCard, 'allowSwapCard');
    guardPreGameToggle(dom.toggleAllowUndoCard, 'allowUndoCard');
    guardPreGameToggle(dom.toggleAllowResetTimer, 'allowResetTimer');

    dom.btnPartyThemesAll.addEventListener('click', () => {
      if (isGameInProgress()) return;
      state.setup.selectedThemes = ['all'];
      saveState();
      renderPartyThemePicker(false);
    });

    dom.setupCategoryTargetOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || btn.disabled) return;
      if (isGameInProgress()) {
        showToast('🔒 A meta por categoria só pode ser alterada antes de iniciar o jogo.', 'warn');
        return;
      }
      state.setup.targetPerCategory = clamp(Number(btn.dataset.catTarget) || 1, 1, 5);
      saveState();
      renderSetupScreen();
    });

    dom.setupTimerOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || btn.disabled) return;
      if (isGameInProgress()) {
        showToast('🔒 O tempo só pode ser alterado antes de iniciar o jogo.', 'warn');
        return;
      }
      state.setup.timerDuration = Number(btn.dataset.seconds) || 30;
      resetTimerTo(state.setup.timerDuration, false);
      syncPillGroup(dom.setupTimerOptions, 'seconds', String(state.setup.timerDuration));
      saveState();
    });

    dom.inputRefereeName.addEventListener('input', (e) => {
      if (isGameInProgress()) return;
      state.setup.refereeName = e.target.value;
      saveState();
    });

    // Começar Jogo
    dom.btnStartGame.addEventListener('click', startNewGameFromSetup);

    // Dado Digital & Escolha de Bifurcação no Mapa
    dom.btnRollDice.addEventListener('click', handleRollDice);
    dom.btnForkChoiceA.addEventListener('click', () => chooseForkBranch(0));
    dom.btnForkChoiceB.addEventListener('click', () => chooseForkBranch(1));

    // Gesto de deslizar para cima para ver a carta secreta
    initPeekCurtainGesture();

    // Controlo da resposta na categoria Azul (permanece atrás da cortina)
    dom.btnToggleAzulAnswer.addEventListener('click', () => {
      if (!state.game || state.game.activeCategory !== 'azul') return;
      state.game.answerRevealed = !state.game.answerRevealed;
      saveState();
      renderCardPhase();
      if (state.game.answerRevealed) {
        showToast('👁 Resposta pronta! Desliza a cortina para cima para confirmar.', 'info');
      }
    });

    dom.btnCancelCard.addEventListener('click', () => {
      if (!state.game || !getActiveRules().allowUndoCard) return;
      stopTimerInterval();
      cancelSpeech();
      closePeekCurtain(true);
      timer.running = false;
      state.game.phase = 'choose';
      state.game.activeCategory = null;
      state.game.activeCard = null;
      state.game.timerState = null;
      saveState();
      renderGameScreen();
    });

    dom.btnDrawAnother.addEventListener('click', () => {
      if (!state.game || !state.game.activeCategory) return;
      const rules = getActiveRules();
      const skipsUsed = Number(state.game.skipsUsedThisRound) || 0;
      if (!rules.allowSwapCard && skipsUsed >= 1) {
        showToast('⏭ Já usaste o teu Skip nesta ronda!', 'warn');
        return;
      }

      const nextCard = drawCardFromCategory(state.game.activeCategory);
      if (!nextCard) return;

      state.game.activeCard = nextCard;
      state.game.answerRevealed = false;
      state.game.hasPeeked = false;
      state.game.skipsUsedThisRound = skipsUsed + 1;
      closePeekCurtain(true);

      // Anti-batota: se o cronómetro já estava a correr ou pausado a meio, não reinicia o tempo!
      if (!timer.running && timer.remainingMs >= timer.duration * 1000 && !timer.expired) {
        resetTimerTo(rules.timerDuration, true);
      } else {
        syncTimerStateToGame();
      }

      saveState();
      renderCardPhase();
      showToast(
        rules.allowSwapCard
          ? '🔀 Nova carta sorteada (oculta atrás da cortina)!'
          : '⏭ Skip usado (0/1 restante nesta ronda)! Nova carta oculta.',
        'info'
      );
    });

    // Cronómetro
    dom.btnTimerToggle.addEventListener('click', toggleTimer);
    dom.btnTimerReset.addEventListener('click', () => {
      if (!getActiveRules().allowResetTimer) return;
      resetTimerTo(timer.duration, true);
    });

    // Fim de Ronda
    dom.btnRoundHit.addEventListener('click', handleRoundHit);
    dom.btnRoundMiss.addEventListener('click', handleRoundMiss);

    // Vitória
    dom.btnPlayAgainSame.addEventListener('click', startSameTeamsNewGame);
    dom.btnNewGameSetup.addEventListener('click', () => {
      stopConfetti();
      state.game = null;
      state.view = 'setup';
      saveState();
      switchScreen('setup');
      renderSetupScreen();
    });

    // Definições de Conforto no Modal
    dom.toggleSound.addEventListener('change', (e) => {
      state.prefs.sound = e.target.checked;
      if (!state.prefs.sound) cancelSpeech();
      saveState();
    });

    dom.toggleVibration.addEventListener('change', (e) => {
      state.prefs.vibration = e.target.checked;
      saveState();
    });

    dom.btnModalEditSetup.addEventListener('click', () => {
      // Não apaga nem reinicia o timer guardado (apenas pausa o intervalo local e preserva timerState)
      if (timer.running) {
        pauseTimer();
      }
      closeModal(dom.modalRules);
      state.view = 'setup';
      saveState();
      switchScreen('setup');
      renderSetupScreen();
    });

    dom.btnModalNewGame.addEventListener('click', () => {
      closeModal(dom.modalRules);
      discardActiveGameToSetup();
    });
  }

  /* ------------------------------------------------------------------------
     Histórico de Partidas (Gravação Automática & Eliminação Manual)
     ------------------------------------------------------------------------ */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) {
        gameHistory = [];
      } else {
        const parsed = JSON.parse(raw);
        gameHistory = Array.isArray(parsed) ? parsed : [];
      }
    } catch (err) {
      console.warn('Não foi possível restaurar o histórico:', err);
      gameHistory = [];
    }
    updateHistoryBadges();
  }

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(gameHistory));
    } catch (err) {
      console.warn('Falha ao guardar histórico:', err);
    }
    updateHistoryBadges();
  }

  function formatHistoryDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function recordGameHistory(entry) {
    if (!entry || typeof entry !== 'object') return;
    const item = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      gameId: entry.gameId || 'party',
      gameName: entry.gameName || 'Jogo',
      gameIcon: entry.gameIcon || '🏆',
      playedAt: new Date().toISOString(),
      winnerLabel: entry.winnerLabel || '—',
      winnerColor: entry.winnerColor || '',
      winnerPointsLabel: entry.winnerPointsLabel || '',
      summary: entry.summary || '',
      participants: Array.isArray(entry.participants) ? entry.participants : []
    };
    gameHistory.unshift(item);
    if (gameHistory.length > MAX_HISTORY_ENTRIES) {
      gameHistory.length = MAX_HISTORY_ENTRIES;
    }
    saveHistory();
    if (dom.modalHistory && !dom.modalHistory.classList.contains('hidden')) {
      renderHistoryModal();
    }
  }

  function deleteHistoryEntry(entryId) {
    gameHistory = gameHistory.filter((item) => item.id !== entryId);
    saveHistory();
    renderHistoryModal();
    if (dom.screenStats && !dom.screenStats.classList.contains('hidden')) {
      renderStatsScreen();
    }
    showToast('🗑 Partida eliminada do histórico.', 'info');
  }

  function clearAllHistory() {
    gameHistory = [];
    saveHistory();
    dom.historyClearConfirm.classList.add('hidden');
    renderHistoryModal();
    if (dom.screenStats && !dom.screenStats.classList.contains('hidden')) {
      renderStatsScreen();
    }
    showToast('🗑 Histórico de partidas limpo.', 'info');
  }

  function updateHistoryBadges() {
    const count = gameHistory.length;
    if (dom.historyCountBadge) {
      dom.historyCountBadge.textContent = count > 99 ? '99+' : String(count);
      dom.historyCountBadge.classList.toggle('hidden', count === 0);
    }
    if (dom.hubHistoryCount) {
      dom.hubHistoryCount.textContent = `${count} ${count === 1 ? 'partida' : 'partidas'}`;
    }
    if (dom.hubHistorySubtitle) {
      if (count === 0) {
        dom.hubHistorySubtitle.textContent = 'O resultado de cada jogo (equipas, vencedor e pontos) é guardado automaticamente no final.';
      } else {
        const latest = gameHistory[0];
        const ptsPart = latest.winnerPointsLabel ? ` (${latest.winnerPointsLabel})` : '';
        dom.hubHistorySubtitle.textContent = `Última partida: ${latest.gameIcon} ${latest.gameName} — Vencedor: ${latest.winnerLabel}${ptsPart}.`;
      }
    }
  }

  function renderHistoryModal() {
    if (!dom.historyList) return;

    dom.historyFilterPills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.historyFilter === historyFilter);
    });

    const filtered = historyFilter === 'all'
      ? gameHistory
      : gameHistory.filter((item) => item.gameId === historyFilter);

    const totalCount = gameHistory.length;
    dom.historySummaryText.textContent = historyFilter === 'all'
      ? `${totalCount} ${totalCount === 1 ? 'partida guardada' : 'partidas guardadas'}`
      : `${filtered.length} de ${totalCount} ${totalCount === 1 ? 'partida' : 'partidas'}`;

    dom.btnHistoryClearAll.classList.toggle('hidden', totalCount === 0);
    if (totalCount === 0) {
      dom.historyClearConfirm.classList.add('hidden');
    }

    dom.historyEmptyState.classList.toggle('hidden', filtered.length > 0);
    dom.historyList.innerHTML = '';

    filtered.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'history-item-card';

      const dateStr = formatHistoryDate(entry.playedAt);
      const summaryHtml = entry.summary
        ? ` · ${escapeHtml(entry.summary)}`
        : '';

      const participantsHtml = (entry.participants || [])
        .map((p) => {
          let membersList = [];
          if (Array.isArray(p.memberDetails) && p.memberDetails.length > 0) {
            membersList = p.memberDetails.map((m) => {
              const nick = m.nicknameId ? getNicknameById(m.nicknameId) : null;
              if (nick && nick.name.toLowerCase() !== String(m.name || '').toLowerCase()) {
                return `${m.name} (@${nick.name})`;
              }
              return m.name;
            });
          } else if (Array.isArray(p.members) && p.members.length > 0) {
            membersList = p.members;
          }
          const membersHtml = membersList.length > 0
            ? `<span class="history-participant-members">${escapeHtml(membersList.join(' • '))}</span>`
            : '';
          const ownNick = p.nicknameId ? getNicknameById(p.nicknameId) : null;
          const nickSuffix = ownNick && ownNick.name.toLowerCase() !== String(p.name || '').toLowerCase()
            ? ` (@${ownNick.name})`
            : '';
          const dotColor = p.color || '#6366f1';
          const scoreText = p.pointsLabel != null && p.pointsLabel !== ''
            ? p.pointsLabel
            : `${p.points ?? 0} pts`;
          return `
            <div class="history-participant-row ${p.isWinner ? 'is-winner' : ''}">
              <div class="history-participant-left">
                <span class="history-participant-dot" style="background:${escapeHtml(dotColor)};"></span>
                <div class="history-participant-text">
                  <span class="history-participant-name">${p.isWinner ? '🏆 ' : ''}${escapeHtml(p.name)}${escapeHtml(nickSuffix)}</span>
                  ${membersHtml}
                </div>
              </div>
              <span class="history-participant-score">${escapeHtml(scoreText)}</span>
            </div>
          `;
        })
        .join('');

      card.innerHTML = `
        <div class="history-item-head">
          <div class="history-item-meta">
            <div class="history-item-game">
              <span>${escapeHtml(entry.gameIcon)}</span>
              <span>${escapeHtml(entry.gameName)}</span>
            </div>
            <div class="history-item-date">${escapeHtml(dateStr)}${summaryHtml}</div>
          </div>
          <button type="button" class="btn btn-danger-soft btn-xs history-delete-btn" data-delete-history="${escapeHtml(entry.id)}" aria-label="Eliminar partida do histórico" title="Eliminar partida">
            🗑 Eliminar
          </button>
        </div>
        <div class="history-winner-banner">
          <span class="history-winner-name" ${entry.winnerColor ? `style="color:${escapeHtml(entry.winnerColor)};"` : ''}>
            🏆 Vencedor: ${escapeHtml(entry.winnerLabel)}
          </span>
          ${entry.winnerPointsLabel ? `<span class="history-winner-pts">${escapeHtml(entry.winnerPointsLabel)}</span>` : ''}
        </div>
        ${participantsHtml ? `<div class="history-participants">${participantsHtml}</div>` : ''}
      `;

      const delBtn = card.querySelector('[data-delete-history]');
      if (delBtn) {
        delBtn.addEventListener('click', () => deleteHistoryEntry(entry.id));
      }

      dom.historyList.appendChild(card);
    });
  }

  function openHistoryModal() {
    dom.historyClearConfirm.classList.add('hidden');
    renderHistoryModal();
    openModal(dom.modalHistory);
  }

  /* ------------------------------------------------------------------------
     Nicknames & Página de Estatísticas
     ------------------------------------------------------------------------ */
  function loadNicknames() {
    try {
      const raw = localStorage.getItem(NICKNAMES_STORAGE_KEY);
      if (!raw) {
        nicknames = [];
      } else {
        const parsed = JSON.parse(raw);
        nicknames = Array.isArray(parsed) ? parsed : [];
      }
    } catch (err) {
      console.warn('Não foi possível restaurar nicknames:', err);
      nicknames = [];
    }
    updateNicknamesBadges();
  }

  function saveNicknames() {
    try {
      localStorage.setItem(NICKNAMES_STORAGE_KEY, JSON.stringify(nicknames));
    } catch (err) {
      console.warn('Falha ao guardar nicknames:', err);
    }
    updateNicknamesBadges();
  }

  function getNicknameById(id) {
    if (!id) return null;
    return nicknames.find((n) => n.id === id) || null;
  }

  function addNickname(rawName) {
    const clean = String(rawName || '').trim().replace(/^@+/, '').trim();
    if (!clean) {
      return { ok: false, error: 'Escreve um nickname válido.' };
    }
    const exists = nicknames.some((n) => n.name.toLowerCase() === clean.toLowerCase());
    if (exists) {
      return { ok: false, error: `O nickname «@${clean}» já existe.` };
    }
    const nick = {
      id: `nick-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: clean.slice(0, 22),
      color: TEAM_COLOR_PALETTE[nicknames.length % TEAM_COLOR_PALETTE.length],
      createdAt: new Date().toISOString()
    };
    nicknames.push(nick);
    saveNicknames();
    return { ok: true, nickname: nick };
  }

  function deleteNickname(id) {
    const target = getNicknameById(id);
    nicknames = nicknames.filter((n) => n.id !== id);
    saveNicknames();
    renderStatsScreen();
    if (target) {
      showToast(`🗑 Nickname @${target.name} removido.`, 'info');
    }
  }

  function updateNicknamesBadges() {
    const count = nicknames.length;
    if (dom.hubNicknamesCount) {
      dom.hubNicknamesCount.textContent = `${count} ${count === 1 ? 'nickname' : 'nicknames'}`;
    }
    if (dom.statsNicknamesBadge) {
      dom.statsNicknamesBadge.textContent = `${count} ${count === 1 ? 'criado' : 'criados'}`;
    }
  }

  function openQuickNicknameModal(onCreated) {
    quickNicknameCallback = onCreated || null;
    dom.inputQuickNickname.value = '';
    dom.quickNicknameError.classList.add('hidden');
    openModal(dom.modalQuickNickname);
    setTimeout(() => dom.inputQuickNickname.focus(), 60);
  }

  function createNicknameSelect(currentNicknameId, opts = {}) {
    const { disabled = false, onChange = null, onRefresh = null } = opts;
    const select = document.createElement('select');
    select.className = 'select-input nickname-select';
    select.disabled = Boolean(disabled);
    select.setAttribute('aria-label', 'Associar a um nickname');

    const validCurrent = currentNicknameId && getNicknameById(currentNicknameId) ? currentNicknameId : '';

    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = '🏷️ Nickname...';
    select.appendChild(noneOpt);

    nicknames.forEach((n) => {
      const opt = document.createElement('option');
      opt.value = n.id;
      opt.textContent = `@${n.name}`;
      if (n.id === validCurrent) opt.selected = true;
      select.appendChild(opt);
    });

    const newOpt = document.createElement('option');
    newOpt.value = '__new__';
    newOpt.textContent = '➕ Novo nickname...';
    select.appendChild(newOpt);

    select.value = validCurrent;

    select.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === '__new__') {
        select.value = validCurrent;
        openQuickNicknameModal((newNick) => {
          if (typeof onChange === 'function') onChange(newNick.id);
          if (typeof onRefresh === 'function') onRefresh();
        });
        return;
      }
      if (typeof onChange === 'function') onChange(val);
    });

    return select;
  }

  function computeNicknameStats(filterGameId = 'all') {
    const statsMap = new Map();
    nicknames.forEach((nick) => {
      statsMap.set(nick.id, {
        nickname: nick,
        gamesPlayed: 0,
        wins: 0,
        totalPoints: 0,
        byGame: {},
        aliases: new Set()
      });
    });

    const relevantHistory = filterGameId === 'all'
      ? gameHistory
      : gameHistory.filter((entry) => entry.gameId === filterGameId);

    relevantHistory.forEach((entry) => {
      const seenInMatch = new Set();
      (entry.participants || []).forEach((p) => {
        const details = [];
        if (Array.isArray(p.memberDetails) && p.memberDetails.length > 0) {
          p.memberDetails.forEach((m) => {
            if (m && m.nicknameId) details.push({ name: m.name || '', nicknameId: m.nicknameId });
          });
        } else if (p.nicknameId) {
          details.push({ name: p.name || '', nicknameId: p.nicknameId });
        }

        details.forEach((d) => {
          const rec = statsMap.get(d.nicknameId);
          if (!rec || seenInMatch.has(d.nicknameId)) return;
          seenInMatch.add(d.nicknameId);

          const pts = Number(p.points) || 0;
          const won = Boolean(p.isWinner);
          rec.gamesPlayed += 1;
          rec.totalPoints += pts;
          if (won) rec.wins += 1;

          if (!rec.byGame[entry.gameId]) {
            rec.byGame[entry.gameId] = {
              gameName: entry.gameName,
              gameIcon: entry.gameIcon,
              games: 0,
              wins: 0,
              points: 0
            };
          }
          rec.byGame[entry.gameId].games += 1;
          rec.byGame[entry.gameId].points += pts;
          if (won) rec.byGame[entry.gameId].wins += 1;

          const cleanAlias = String(d.name || '').trim();
          if (cleanAlias && cleanAlias.toLowerCase() !== rec.nickname.name.toLowerCase()) {
            rec.aliases.add(cleanAlias);
          }
        });
      });
    });

    return Array.from(statsMap.values()).sort((a, b) =>
      b.wins - a.wins ||
      b.totalPoints - a.totalPoints ||
      b.gamesPlayed - a.gamesPlayed ||
      a.nickname.name.localeCompare(b.nickname.name, 'pt')
    );
  }

  function renderStatsScreen() {
    updateNicknamesBadges();

    // Chips dos nicknames criados
    if (dom.nicknamesChipsList) {
      dom.nicknamesChipsList.innerHTML = '';
      if (nicknames.length === 0) {
        const hint = document.createElement('p');
        hint.className = 'muted small';
        hint.textContent = 'Ainda não criaste nenhum nickname.';
        dom.nicknamesChipsList.appendChild(hint);
      } else {
        nicknames.forEach((nick) => {
          const chip = document.createElement('span');
          chip.className = 'nickname-chip';
          chip.innerHTML = `
            <span class="nickname-chip-dot" style="background:${escapeHtml(nick.color)};"></span>
            <span>@${escapeHtml(nick.name)}</span>
            <button type="button" class="nickname-chip-remove" aria-label="Remover nickname ${escapeHtml(nick.name)}" title="Remover nickname">✕</button>
          `;
          chip.querySelector('.nickname-chip-remove').addEventListener('click', () => deleteNickname(nick.id));
          dom.nicknamesChipsList.appendChild(chip);
        });
      }
    }

    // Filtros de jogo
    if (dom.statsGameFilterPills) {
      dom.statsGameFilterPills.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.statsFilter === statsGameFilter);
      });
    }

    // Ranking & Estatísticas
    const statsList = computeNicknameStats(statsGameFilter);
    dom.statsEmptyState.classList.toggle('hidden', statsList.length > 0);
    dom.statsLeaderboard.innerHTML = '';

    statsList.forEach((rec, idx) => {
      const winRate = rec.gamesPlayed > 0 ? Math.round((rec.wins / rec.gamesPlayed) * 100) : 0;
      const medal = idx === 0 && rec.gamesPlayed > 0 ? '🥇' : idx === 1 && rec.gamesPlayed > 0 ? '🥈' : idx === 2 && rec.gamesPlayed > 0 ? '🥉' : `#${idx + 1}`;
      const breakdownPills = Object.values(rec.byGame)
        .map((g) => `<span class="stats-game-pill">${escapeHtml(g.gameIcon)} ${escapeHtml(g.gameName)}: ${g.wins}V / ${g.games}J (${g.points} pts)</span>`)
        .join('');
      const aliasesArr = Array.from(rec.aliases);
      const aliasesHtml = aliasesArr.length > 0
        ? `<div class="stats-aliases-line">Usado com os nomes: <strong>${escapeHtml(aliasesArr.join(', '))}</strong></div>`
        : '';

      const card = document.createElement('article');
      card.className = `stats-player-card ${idx === 0 && rec.wins > 0 ? 'is-leader' : ''}`;
      card.innerHTML = `
        <div class="stats-player-top">
          <div class="stats-player-identity">
            <span class="stats-rank-badge">${medal}</span>
            <span class="nickname-chip-dot" style="background:${escapeHtml(rec.nickname.color)};"></span>
            <span class="stats-player-name">@${escapeHtml(rec.nickname.name)}</span>
          </div>
          <span class="badge badge-subtle">${winRate}% vitórias</span>
        </div>
        <div class="stats-metrics-grid">
          <div class="stats-metric-box">
            <span class="stats-metric-value">${rec.wins}</span>
            <span class="stats-metric-label">Vitórias</span>
          </div>
          <div class="stats-metric-box">
            <span class="stats-metric-value">${rec.gamesPlayed}</span>
            <span class="stats-metric-label">Partidas</span>
          </div>
          <div class="stats-metric-box">
            <span class="stats-metric-value">${rec.totalPoints}</span>
            <span class="stats-metric-label">Pontos</span>
          </div>
          <div class="stats-metric-box">
            <span class="stats-metric-value">${winRate}%</span>
            <span class="stats-metric-label">Taxa Vit.</span>
          </div>
        </div>
        ${breakdownPills ? `<div class="stats-breakdown-row">${breakdownPills}</div>` : ''}
        ${aliasesHtml}
      `;
      dom.statsLeaderboard.appendChild(card);
    });
  }

  function openStatsScreen() {
    if (timer.running) {
      pauseTimer();
    }
    cancelSpeech();
    stopConfetti();
    hideAllScreens();
    setActiveHubArea('stats');
    dom.screenStats.classList.remove('hidden');
    dom.nicknameFormError.classList.add('hidden');
    renderStatsScreen();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     API Partilhada do Hub (usada por escala.js, avalon.js e impostor.js)
     ------------------------------------------------------------------------ */
  window.PartyHub = {
    TEAM_COLOR_PALETTE,
    formatThemeMeta,
    clamp,
    shuffleArray,
    escapeHtml,
    showToast,
    playTone,
    playSuccessSound,
    playVictoryFanfare,
    vibrateDevice,
    startConfetti,
    stopConfetti,
    openModal,
    closeModal,
    recordGameHistory,
    openHistoryModal,
    openStatsScreen,
    getNicknameById,
    createNicknameSelect,
    openRulesModal: () => {
      syncModalPreferencesUI();
      openModal(dom.modalRules);
    },
    hideAllScreens,
    openHubScreen,
    refreshHubBadges,
    markUserInteraction: () => {
      hasUserInteracted = true;
    },
    registerEscalaController(ctrl) {
      escalaController = ctrl;
      refreshHubBadges();
      let savedArea = 'hub';
      try {
        savedArea = localStorage.getItem(HUB_AREA_KEY) || 'hub';
      } catch {
        savedArea = 'hub';
      }
      if (savedArea === 'escala' && ctrl && ctrl.isGameInProgress()) {
        openEscalaGameArea();
      }
    },
    registerAvalonController(ctrl) {
      avalonController = ctrl;
      refreshHubBadges();
      let savedArea = 'hub';
      try {
        savedArea = localStorage.getItem(HUB_AREA_KEY) || 'hub';
      } catch {
        savedArea = 'hub';
      }
      if (savedArea === 'avalon' && ctrl && ctrl.isGameInProgress()) {
        openAvalonGameArea();
      }
    },
    registerImpostorController(ctrl) {
      impostorController = ctrl;
      refreshHubBadges();
      let savedArea = 'hub';
      try {
        savedArea = localStorage.getItem(HUB_AREA_KEY) || 'hub';
      } catch {
        savedArea = 'hub';
      }
      if (savedArea === 'impostor' && ctrl && ctrl.isGameInProgress()) {
        openImpostorGameArea();
      }
    },
    registerDuelosController(ctrl) {
      duelosController = ctrl;
      refreshHubBadges();
      let savedArea = 'hub';
      try {
        savedArea = localStorage.getItem(HUB_AREA_KEY) || 'hub';
      } catch {
        savedArea = 'hub';
      }
      if (savedArea === 'duelos' && ctrl && ctrl.isGameInProgress()) {
        openDuelosGameArea();
      }
    },
    registerCadeia5sController(ctrl) {
      cadeia5sController = ctrl;
      refreshHubBadges();
      let savedArea = 'hub';
      try {
        savedArea = localStorage.getItem(HUB_AREA_KEY) || 'hub';
      } catch {
        savedArea = 'hub';
      }
      if (savedArea === 'cadeia5s' && ctrl && ctrl.isGameInProgress()) {
        openCadeia5sGameArea();
      }
    }
  };

  /* ------------------------------------------------------------------------
     Arranque da Aplicação
     ------------------------------------------------------------------------ */
  async function init() {
    loadState();
    loadNicknames();
    loadHistory();
    applyTheme();

    timer.duration = getActiveRules().timerDuration || 30;
    timer.remainingMs = timer.duration * 1000;

    bindEvents();
    initPWA();
    renderSetupScreen();

    try {
      await loadAllDecks();
    } catch (err) {
      console.error('Erro ao carregar os ficheiros JSON das cartas:', err);
      showToast('⚠️ Abre a app através de um servidor local (ex: Live Server) ou Netlify para carregar os JSON.', 'warn');
    }

    let savedArea = 'hub';
    try {
      savedArea = localStorage.getItem(HUB_AREA_KEY) || 'hub';
    } catch {
      savedArea = 'hub';
    }

    // Se houve refresh durante uma partida ativa, restaura diretamente o jogo em curso
    if (savedArea === 'party' && state.game && state.game.active) {
      openPartyGameArea();
      return;
    }
    if (savedArea === 'escala' && escalaController && escalaController.isGameInProgress()) {
      openEscalaGameArea();
      return;
    }
    if (savedArea === 'avalon' && avalonController && avalonController.isGameInProgress()) {
      openAvalonGameArea();
      return;
    }
    if (savedArea === 'impostor' && impostorController && impostorController.isGameInProgress()) {
      openImpostorGameArea();
      return;
    }
    if (savedArea === 'duelos' && duelosController && duelosController.isGameInProgress()) {
      openDuelosGameArea();
      return;
    }
    if (savedArea === 'cadeia5s' && cadeia5sController && cadeia5sController.isGameInProgress()) {
      openCadeia5sGameArea();
      return;
    }

    // Por defeito ao abrir a app, mostra o Hub Principal
    openHubScreen();
  }

  init();
})();
