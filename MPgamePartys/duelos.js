/* ==========================================================================
   Duelos & Apostas — 5.º Jogo do Party Hub (Betting / Party Mode)
   20 Minijogos Interativos, Apostas x2.0, Vetos, Modo Festa & Maldições
   ========================================================================== */

(() => {
  'use strict';

  const DUELOS_STORAGE_KEY = 'party_hub_duelos_v1';
  const DATA_FILES = {
    minijogos: './data/duelos/minijogos.json',
    curses: './data/duelos/curses.json',
    categorias: './data/duelos/categorias.json'
  };

  const CATEGORY_META = {
    logica: { label: 'Lógica', icon: '🧠', cls: 'duelos-cat-logica' },
    memoria: { label: 'Memória', icon: '🧩', cls: 'duelos-cat-memoria' },
    bluff: { label: 'Bluff', icon: '🎭', cls: 'duelos-cat-bluff' },
    ritmo: { label: 'Ritmo', icon: '⚡', cls: 'duelos-cat-ritmo' },
    fisico: { label: 'Físico & Caos', icon: '💪', cls: 'duelos-cat-fisico' }
  };

  const Hub = window.PartyHub;
  if (!Hub) return;

  let allMinigames = [];
  let allCurses = [];
  let categoriasData = {
    ping_pong: [],
    leilao: [],
    associacao: [],
    cinco_segundos: [],
    estimativas: [],
    debates_sociais: [],
    conjuntos_memoria: [],
    perguntas_letra_proibida: []
  };
  let dataLoaded = false;
  let dState = createDefaultDuelosState();

  // Timers ativos das ferramentas dos minijogos (limpos ao trocar de fase/ecrã)
  let activeToolIntervals = [];
  let activeToolTimeouts = [];

  // Estado transitório da aposta atual na UI
  let currentBetDraft = {
    targetIndex: null,
    amount: null
  };

  // Tipo de vitória selecionado pelo árbitro ('skill' | 'bluff')
  let selectedWinType = 'skill';

  const $ = (id) => document.getElementById(id);

  const dom = {
    screenSetup: $('screen-duelos-setup'),
    screenGame: $('screen-duelos-game'),

    // Setup
    resumeBanner: $('duelos-resume-banner'),
    resumeSubtitle: $('duelos-resume-subtitle'),
    btnResume: $('btn-duelos-resume'),
    btnDiscard: $('btn-duelos-discard'),

    playersCard: $('duelos-players-card'),
    btnPlayersMinus: $('btn-duelos-players-minus'),
    btnPlayersPlus: $('btn-duelos-players-plus'),
    playersCount: $('duelos-players-count'),
    playersList: $('duelos-players-list'),

    setupRulesCard: $('duelos-setup-rules-card'),
    lockBanner: $('duelos-lock-banner'),
    btnCoinsMinus: $('btn-duelos-coins-minus'),
    coinsDisplay: $('duelos-coins-display'),
    btnCoinsPlus: $('btn-duelos-coins-plus'),
    btnRoundsMinus: $('btn-duelos-rounds-minus'),
    roundsDisplay: $('duelos-rounds-display'),
    btnRoundsPlus: $('btn-duelos-rounds-plus'),

    togglePunishment: $('toggle-duelos-punishment'),
    toggleParty: $('toggle-duelos-party'),
    toggleCurses: $('toggle-duelos-curses'),
    btnCatsAll: $('btn-duelos-cats-all'),
    catChips: $('duelos-cat-chips'),
    catsSummary: $('duelos-cats-summary'),

    validationError: $('duelos-validation-error'),
    btnStart: $('btn-duelos-start'),

    // Game Meta & Curse
    roundBadge: $('duelos-round-badge'),
    phaseBadge: $('duelos-phase-badge'),
    scoreboardStrip: $('duelos-scoreboard-strip'),
    curseBanner: $('duelos-curse-banner'),
    curseTitle: $('duelos-curse-title'),
    curseDesc: $('duelos-curse-desc'),
    btnCursePenalty: $('btn-duelos-curse-penalty'),
    cursePenaltyPanel: $('duelos-curse-penalty-panel'),
    cursePlayers: $('duelos-curse-players'),

    // Phase 0: Matchup & Veto
    phaseMatchup: $('duelos-phase-matchup'),
    matchupVs: $('duelos-matchup-vs'),
    matchupCatBadge: $('duelos-matchup-cat-badge'),
    matchupDuration: $('duelos-matchup-duration'),
    matchupName: $('duelos-matchup-name'),
    matchupPreview: $('duelos-matchup-preview'),
    btnVetoA: $('btn-duelos-veto-a'),
    btnVetoB: $('btn-duelos-veto-b'),
    vetoStatus: $('duelos-veto-status'),
    btnStartBetting: $('btn-duelos-start-betting'),

    // Phase 1: Betting
    phaseBetting: $('duelos-phase-betting'),
    betProgress: $('duelos-bet-progress'),
    betHeading: $('duelos-bet-heading'),
    betGate: $('duelos-bet-gate'),
    betGateName: $('duelos-bet-gate-name'),
    btnBetReveal: $('btn-duelos-bet-reveal'),
    betPanel: $('duelos-bet-panel'),
    bettorName: $('duelos-bettor-name'),
    bettorCoins: $('duelos-bettor-coins'),
    betMgName: $('duelos-bet-mg-name'),
    betTargets: $('duelos-bet-targets'),
    betAmountSection: $('duelos-bet-amount-section'),
    betAmounts: $('duelos-bet-amounts'),
    betPayoutPreview: $('duelos-bet-payout-preview'),
    betBrokeNotice: $('duelos-bet-broke-notice'),
    btnConfirmBet: $('btn-duelos-confirm-bet'),

    // Phase 2: Referee & Minigame Tool
    phaseReferee: $('duelos-phase-referee'),
    refCatBadge: $('duelos-ref-cat-badge'),
    refDuration: $('duelos-ref-duration'),
    refTitle: $('duelos-ref-title'),
    refDuelists: $('duelos-ref-duelists'),
    refRules: $('duelos-ref-rules'),
    btnOpenTool: $('btn-duelos-open-tool'),
    toolStage: $('duelos-tool-stage'),
    verdictBox: $('duelos-verdict-box'),
    winTypePills: $('duelos-win-type-pills'),
    btnWinA: $('btn-duelos-win-a'),
    btnWinB: $('btn-duelos-win-b'),

    // Phase 3: Summary
    phaseSummary: $('duelos-phase-summary'),
    sumWinnerBadge: $('duelos-sum-winner-badge'),
    sumWinnerName: $('duelos-sum-winner-name'),
    sumMeta: $('duelos-sum-meta'),
    sumPayouts: $('duelos-sum-payouts'),
    btnNextRound: $('btn-duelos-next-round'),

    // Phase 4: Podium
    phasePodium: $('duelos-phase-podium'),
    podiumWinnerName: $('duelos-podium-winner-name'),
    podiumSubtitle: $('duelos-podium-subtitle'),
    punishmentCard: $('duelos-punishment-card'),
    punishmentText: $('duelos-punishment-text'),
    podiumStandings: $('duelos-podium-standings'),
    podiumHistoryLog: $('duelos-podium-history-log'),
    btnPlayAgain: $('btn-duelos-play-again'),
    btnNewConfig: $('btn-duelos-new-config'),
    btnPodiumHub: $('btn-duelos-podium-hub'),

    // Rules Modal
    modalRules: $('modal-rules'),
    modalLockedSummary: $('modal-duelos-locked-summary'),
    modalLockedList: $('modal-duelos-locked-list'),
    modalControls: $('modal-duelos-controls'),
    btnModalSetup: $('btn-modal-duelos-setup'),
    btnModalNewGame: $('btn-modal-duelos-new-game')
  };

  /* ------------------------------------------------------------------------
     Utilitários & Gestão de Timers
     ------------------------------------------------------------------------ */
  function clearToolTimers() {
    activeToolIntervals.forEach((id) => clearInterval(id));
    activeToolTimeouts.forEach((id) => clearTimeout(id));
    activeToolIntervals = [];
    activeToolTimeouts = [];
  }

  function registerInterval(fn, ms) {
    const id = setInterval(fn, ms);
    activeToolIntervals.push(id);
    return id;
  }

  function registerTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    activeToolTimeouts.push(id);
    return id;
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function pickRandom(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getCategoryMeta(cat) {
    return CATEGORY_META[cat] || { label: 'Duelo', icon: '⚡', cls: 'duelos-cat-logica' };
  }

  /* ------------------------------------------------------------------------
     Estado Padrão & Persistência (localStorage)
     ------------------------------------------------------------------------ */
  function createDefaultDuelosState() {
    return {
      setup: {
        playerCount: 4,
        players: [{ name: '' }, { name: '' }, { name: '' }, { name: '' }],
        startingCoins: 12,
        totalRounds: 3,
        punishmentMode: true,
        partyMode: false,
        cursesMode: false,
        selectedCategories: ['all']
      },
      minigameQueue: [],
      curseQueue: [],
      game: null,
      view: 'setup' // 'setup' | 'game'
    };
  }

  function syncSetupPlayersArray() {
    const count = Hub.clamp(Number(dState.setup.playerCount) || 4, 3, 12);
    dState.setup.playerCount = count;
    while (dState.setup.players.length < count) {
      dState.setup.players.push({ name: '' });
    }
    if (dState.setup.players.length > count) {
      dState.setup.players = dState.setup.players.slice(0, count);
    }
    dState.setup.startingCoins = Hub.clamp(Number(dState.setup.startingCoins) || 12, 4, 30);
    dState.setup.totalRounds = Hub.clamp(Number(dState.setup.totalRounds) || 3, 1, 20);
  }

  function loadDuelosState() {
    try {
      const raw = localStorage.getItem(DUELOS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const def = createDefaultDuelosState();
      dState = {
        ...def,
        ...parsed,
        setup: { ...def.setup, ...(parsed.setup || {}) },
        minigameQueue: Array.isArray(parsed.minigameQueue) ? parsed.minigameQueue : [],
        curseQueue: Array.isArray(parsed.curseQueue) ? parsed.curseQueue : []
      };
      syncSetupPlayersArray();
    } catch (err) {
      console.warn('Não foi possível restaurar estado de Duelos & Apostas:', err);
      dState = createDefaultDuelosState();
    }
  }

  function saveDuelosState() {
    try {
      localStorage.setItem(DUELOS_STORAGE_KEY, JSON.stringify(dState));
    } catch (err) {
      console.warn('Falha ao guardar Duelos & Apostas:', err);
    }
    Hub.refreshHubBadges();
  }

  function isDuelosInProgress() {
    return Boolean(dState.game && dState.game.active);
  }

  /* ------------------------------------------------------------------------
     Carregamento dos JSON em /data/duelos/
     ------------------------------------------------------------------------ */
  async function loadDuelosData() {
    if (dataLoaded && allMinigames.length > 0) return;

    const [mgRes, cursesRes, catRes] = await Promise.all([
      fetch(DATA_FILES.minijogos, { cache: 'no-cache' }),
      fetch(DATA_FILES.curses, { cache: 'no-cache' }),
      fetch(DATA_FILES.categorias, { cache: 'no-cache' })
    ]);

    if (!mgRes.ok) throw new Error(`Falha ao carregar ${DATA_FILES.minijogos}`);
    allMinigames = await mgRes.json();

    if (cursesRes.ok) {
      allCurses = await cursesRes.json();
    }
    if (catRes.ok) {
      categoriasData = await catRes.json();
    }

    dataLoaded = true;
  }

  function getFilteredMinigames() {
    const activeCats =
      dState.game && dState.game.config && Array.isArray(dState.game.config.selectedCategories)
        ? dState.game.config.selectedCategories
        : Array.isArray(dState.setup.selectedCategories)
          ? dState.setup.selectedCategories
          : ['all'];
    if (!activeCats.length || activeCats.includes('all')) return allMinigames;
    const allowed = new Set(activeCats);
    const filtered = allMinigames.filter((m) => allowed.has(m.categoria));
    return filtered.length > 0 ? filtered : allMinigames;
  }

  function drawNextMinigame(excludeId = null) {
    const pool = getFilteredMinigames();
    if (!pool.length) return null;

    const validIds = new Set(pool.map((m) => m.id));
    if (!Array.isArray(dState.minigameQueue)) {
      dState.minigameQueue = [];
    } else {
      dState.minigameQueue = dState.minigameQueue.filter((id) => validIds.has(id));
    }

    if (dState.minigameQueue.length === 0) {
      dState.minigameQueue = Hub.shuffleArray(pool.map((m) => m.id));
    }

    let nextId = dState.minigameQueue.shift();
    if (excludeId && nextId === excludeId && pool.length > 1) {
      dState.minigameQueue.push(nextId);
      if (dState.minigameQueue.length === 1) {
        dState.minigameQueue = Hub.shuffleArray(
          pool.map((m) => m.id).filter((id) => id !== excludeId)
        );
      }
      nextId = dState.minigameQueue.shift();
    }

    return pool.find((m) => m.id === nextId) || pool[0];
  }

  function drawNextCurse() {
    if (!allCurses.length) return null;
    if (!Array.isArray(dState.curseQueue) || dState.curseQueue.length === 0) {
      dState.curseQueue = Hub.shuffleArray(allCurses.map((c) => c.id));
    }
    const nextId = dState.curseQueue.shift();
    return allCurses.find((c) => c.id === nextId) || allCurses[0];
  }

  /* ------------------------------------------------------------------------
     Emparelhamento Justo de Duelistas
     ------------------------------------------------------------------------ */
  function pickNextDuelists(g) {
    const n = g.players.length;
    const indices = g.players.map((_, i) => i);

    // Ordenar por menos duelos jogados, desempatando aleatoriamente
    const shuffled = Hub.shuffleArray(indices);
    shuffled.sort((a, b) => g.players[a].duelsPlayed - g.players[b].duelsPlayed);

    const lastPairKey = g.lastPairKey || '';

    // Tentar escolher o melhor par de menor contagem sem repetir imediatamente o par anterior
    for (let i = 0; i < shuffled.length; i += 1) {
      for (let j = i + 1; j < shuffled.length; j += 1) {
        const a = shuffled[i];
        const b = shuffled[j];
        const pairKey = [Math.min(a, b), Math.max(a, b)].join('-');
        if (pairKey !== lastPairKey || n <= 2) {
          return Math.random() < 0.5 ? [a, b] : [b, a];
        }
      }
    }

    return [shuffled[0], shuffled[1]];
  }

  /* ------------------------------------------------------------------------
     Navegação Interna
     ------------------------------------------------------------------------ */
  function switchDuelosScreen(viewName) {
    clearToolTimers();
    dState.view = viewName;
    Hub.hideAllScreens();
    dom.screenSetup.classList.toggle('hidden', viewName !== 'setup');
    dom.screenGame.classList.toggle('hidden', viewName !== 'game');
    saveDuelosState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Renderização do Setup
     ------------------------------------------------------------------------ */
  function renderDuelosSetup() {
    syncSetupPlayersArray();
    const locked = isDuelosInProgress();

    // Banner de retomar partida
    dom.resumeBanner.classList.toggle('hidden', !locked);
    if (locked && dState.game) {
      const g = dState.game;
      dom.resumeSubtitle.textContent = `Ronda ${g.currentRound}/${g.config.totalRounds} · ${g.players.length} jogadores`;
    }

    dom.lockBanner.classList.toggle('hidden', !locked);
    dom.playersCard.classList.toggle('is-locked', locked);
    dom.setupRulesCard.classList.toggle('is-locked', locked);

    // Jogadores
    dom.playersCount.textContent = String(dState.setup.playerCount);
    dom.btnPlayersMinus.disabled = locked || dState.setup.playerCount <= 3;
    dom.btnPlayersPlus.disabled = locked || dState.setup.playerCount >= 12;

    dom.playersList.innerHTML = '';
    dState.setup.players.forEach((p, idx) => {
      const row = document.createElement('div');
      row.className = 'player-config-row';

      const idxBadge = document.createElement('span');
      idxBadge.className = 'player-index-badge';
      idxBadge.textContent = `#${idx + 1}`;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 20;
      input.placeholder = `Jogador ${idx + 1}`;
      input.value = p.name || '';
      input.disabled = locked;
      input.setAttribute('aria-label', `Nome do Jogador ${idx + 1}`);
      input.addEventListener('input', (e) => {
        dState.setup.players[idx].name = e.target.value;
        saveDuelosState();
      });

      const nickSelect = Hub.createNicknameSelect({
        value: p.nicknameId || '',
        disabled: locked,
        onChange: (nickId, nickName) => {
          dState.setup.players[idx].nicknameId = nickId;
          if (nickName && !dState.setup.players[idx].name.trim()) {
            dState.setup.players[idx].name = nickName;
            input.value = nickName;
          }
          saveDuelosState();
        }
      });

      row.appendChild(idxBadge);
      row.appendChild(input);
      row.appendChild(nickSelect);
      dom.playersList.appendChild(row);
    });

    // Moedas & Rondas
    dom.coinsDisplay.textContent = String(dState.setup.startingCoins);
    dom.btnCoinsMinus.disabled = locked || dState.setup.startingCoins <= 4;
    dom.btnCoinsPlus.disabled = locked || dState.setup.startingCoins >= 30;

    dom.roundsDisplay.textContent = String(dState.setup.totalRounds);
    dom.btnRoundsMinus.disabled = locked || dState.setup.totalRounds <= 1;
    dom.btnRoundsPlus.disabled = locked || dState.setup.totalRounds >= 20;

    // Toggles
    dom.togglePunishment.checked = Boolean(dState.setup.punishmentMode);
    dom.togglePunishment.disabled = locked;
    dom.toggleParty.checked = Boolean(dState.setup.partyMode);
    dom.toggleParty.disabled = locked;
    dom.toggleCurses.checked = Boolean(dState.setup.cursesMode);
    dom.toggleCurses.disabled = locked;

    renderDuelosCategoryPicker(locked);

    dom.btnStart.disabled = locked;
    dom.btnStart.textContent = locked
      ? '🔒 Partida em Curso (Retoma ou Descarta acima)'
      : '⚡ Começar Duelos & Apostas';
  }

  function renderDuelosCategoryPicker(locked) {
    if (!dom.catChips || !dom.btnCatsAll) return;
    const catKeys = Object.keys(CATEGORY_META);
    const selected = locked && dState.game && dState.game.config
      ? (dState.game.config.selectedCategories || ['all'])
      : (dState.setup.selectedCategories || ['all']);
    const isAll = !selected.length || selected.includes('all');

    dom.btnCatsAll.disabled = locked;
    dom.btnCatsAll.classList.toggle('active', isAll);
    dom.btnCatsAll.classList.toggle('is-selected', isAll);

    dom.catChips.innerHTML = '';
    catKeys.forEach((catKey) => {
      const meta = CATEGORY_META[catKey];
      const isPicked = !isAll && selected.includes(catKey);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn theme-chip ${isPicked ? 'active is-selected' : ''}`;
      btn.dataset.duelosCat = catKey;
      btn.disabled = locked;
      btn.textContent = `${meta.icon} ${meta.label}`;
      btn.addEventListener('click', () => {
        if (isDuelosInProgress()) return;
        let current = Array.isArray(dState.setup.selectedCategories)
          ? [...dState.setup.selectedCategories]
          : ['all'];
        if (current.includes('all')) {
          current = [catKey];
        } else if (current.includes(catKey)) {
          current = current.filter((c) => c !== catKey);
        } else {
          current.push(catKey);
        }
        if (current.length === 0 || current.length >= catKeys.length) {
          current = ['all'];
        }
        dState.setup.selectedCategories = current;
        saveDuelosState();
        renderDuelosCategoryPicker(false);
      });
      dom.catChips.appendChild(btn);
    });

    if (dom.catsSummary) {
      if (dataLoaded && allMinigames.length > 0) {
        const count = getFilteredMinigames().length;
        dom.catsSummary.textContent = isAll
          ? `Todas as categorias ativas (${allMinigames.length} minijogos).`
          : `${selected.length} ${selected.length === 1 ? 'categoria selecionada' : 'categorias selecionadas'} (${count} minijogos).`;
      } else {
        dom.catsSummary.textContent = isAll
          ? 'Todas as categorias ativas.'
          : `${selected.length} ${selected.length === 1 ? 'categoria selecionada' : 'categorias selecionadas'}.`;
      }
    }
  }

  /* ------------------------------------------------------------------------
     Início de Partida & Preparação de Cada Ronda
     ------------------------------------------------------------------------ */
  async function startNewDuelosGame(useExistingPlayers = false) {
    dom.validationError.classList.add('hidden');
    Hub.markUserInteraction();
    Hub.stopConfetti();

    try {
      await loadDuelosData();
    } catch (err) {
      console.error('Erro ao carregar dados de Duelos:', err);
      dom.validationError.textContent = 'Não foi possível carregar os minijogos em /data/duelos/.';
      dom.validationError.classList.remove('hidden');
      return;
    }

    if (!allMinigames.length) {
      dom.validationError.textContent = 'Nenhum minijogo encontrado.';
      dom.validationError.classList.remove('hidden');
      return;
    }

    const cfg = useExistingPlayers && dState.game
      ? { ...dState.game.config }
      : {
          startingCoins: dState.setup.startingCoins,
          totalRounds: dState.setup.totalRounds,
          punishmentMode: Boolean(dState.setup.punishmentMode),
          partyMode: Boolean(dState.setup.partyMode),
          cursesMode: Boolean(dState.setup.cursesMode),
          selectedCategories: Array.isArray(dState.setup.selectedCategories)
            ? [...dState.setup.selectedCategories]
            : ['all']
        };

    const sourcePlayers = useExistingPlayers && dState.game
      ? dState.game.players.map((p) => ({ name: p.name, nicknameId: p.nicknameId || '' }))
      : dState.setup.players.map((p, idx) => ({
          name: (p.name || '').trim() || `Jogador ${idx + 1}`,
          nicknameId: p.nicknameId || ''
        }));

    if (sourcePlayers.length < 3) {
      dom.validationError.textContent = 'São necessários pelo menos 3 jogadores.';
      dom.validationError.classList.remove('hidden');
      return;
    }

    const players = sourcePlayers.map((p, idx) => ({
      id: idx,
      name: p.name,
      nicknameId: p.nicknameId || '',
      coins: cfg.startingCoins,
      sips: 0,
      vetosLeft: 1,
      duelsPlayed: 0,
      duelWins: 0,
      betsWon: 0,
      betsLost: 0
    }));

    dState.game = {
      active: true,
      config: cfg,
      players,
      currentRound: 0,
      lastPairKey: '',
      history: [],
      historyRecorded: false,
      round: null,
      phase: 'matchup' // 'matchup' | 'betting' | 'referee' | 'summary' | 'podium'
    };

    prepareNextRound();
    switchDuelosScreen('game');
    renderDuelosGame();
    Hub.playSuccessSound();
    Hub.showToast('⚡ Partida de Duelos & Apostas iniciada!', 'success');
  }

  function prepareNextRound() {
    const g = dState.game;
    if (!g) return;

    clearToolTimers();
    g.currentRound += 1;
    const [duelistA, duelistB] = pickNextDuelists(g);
    g.lastPairKey = [Math.min(duelistA, duelistB), Math.max(duelistA, duelistB)].join('-');

    const minigame = drawNextMinigame();
    const curse = g.config.cursesMode ? drawNextCurse() : null;
    const bettorOrder = g.players
      .map((_, idx) => idx)
      .filter((idx) => idx !== duelistA && idx !== duelistB);

    g.round = {
      duelistA,
      duelistB,
      minigame,
      curse,
      vetoedBy: [],
      bettorOrder,
      currentBettorPos: 0,
      bettorRevealed: false,
      bets: [], // [{ bettorIndex, targetIndex, amount }]
      toolOpened: false,
      winnerIndex: null,
      winType: minigame && minigame.categoria === 'bluff' ? 'bluff' : 'skill',
      settlement: null
    };

    g.phase = 'matchup';
    currentBetDraft = { targetIndex: null, amount: null };
    selectedWinType = g.round.winType;
    saveDuelosState();
  }

  function discardDuelosToSetup() {
    clearToolTimers();
    Hub.stopConfetti();
    dState.game = null;
    switchDuelosScreen('setup');
    renderDuelosSetup();
    Hub.showToast('Configuração de Duelos & Apostas desbloqueada.', 'info');
  }

  /* ------------------------------------------------------------------------
     Renderização Principal do Ecrã de Jogo
     ------------------------------------------------------------------------ */
  function renderDuelosGame() {
    const g = dState.game;
    if (!g || !g.round) {
      switchDuelosScreen('setup');
      renderDuelosSetup();
      return;
    }

    const r = g.round;
    dom.roundBadge.textContent = `Ronda ${g.currentRound} / ${g.config.totalRounds}`;

    const phaseLabels = {
      matchup: '⚔️ Duelo & Veto',
      betting: '💰 Apostas',
      referee: '🧑‍⚖️ Árbitro',
      summary: '📊 Liquidação',
      podium: '🏆 Pódio Final'
    };
    dom.phaseBadge.textContent = phaseLabels[g.phase] || '⚡ Duelos';

    // Barra de saldo rápida
    const showSips = g.config.partyMode || g.config.cursesMode || g.players.some((p) => p.sips > 0);
    dom.scoreboardStrip.innerHTML = g.players
      .map((p, idx) => {
        const isDuelist = g.phase !== 'podium' && (idx === r.duelistA || idx === r.duelistB);
        return `
          <div class="duelos-score-chip${isDuelist ? ' is-duelist' : ''}">
            <span class="duelos-chip-name">${Hub.escapeHtml(p.name)}</span>
            <span class="duelos-chip-stats">
              <strong>🪙 ${p.coins}</strong>
              ${showSips ? `<span class="duelos-sip-tag">🍺 ${p.sips}</span>` : ''}
            </span>
          </div>
        `;
      })
      .join('');

    // Maldição da ronda (visível durante matchup, betting e referee)
    const showCurse = Boolean(g.config.cursesMode && r.curse && g.phase !== 'podium');
    dom.curseBanner.classList.toggle('hidden', !showCurse);
    if (showCurse) {
      dom.curseTitle.textContent = r.curse.titulo;
      dom.curseDesc.textContent = r.curse.descricao;
      dom.cursePlayers.innerHTML = g.players
        .map(
          (p, idx) => `
          <button type="button" class="pill-btn duelos-curse-player-btn" data-curse-player="${idx}">
            ${Hub.escapeHtml(p.name)} (+1 🍺)
          </button>
        `
        )
        .join('');
    } else {
      dom.cursePenaltyPanel.classList.add('hidden');
    }

    // Mostrar apenas a fase ativa
    dom.phaseMatchup.classList.toggle('hidden', g.phase !== 'matchup');
    dom.phaseBetting.classList.toggle('hidden', g.phase !== 'betting');
    dom.phaseReferee.classList.toggle('hidden', g.phase !== 'referee');
    dom.phaseSummary.classList.toggle('hidden', g.phase !== 'summary');
    dom.phasePodium.classList.toggle('hidden', g.phase !== 'podium');

    if (g.phase === 'matchup') renderMatchupPhase(g);
    else if (g.phase === 'betting') renderBettingPhase(g);
    else if (g.phase === 'referee') renderRefereePhase(g);
    else if (g.phase === 'summary') renderSummaryPhase(g);
    else if (g.phase === 'podium') renderPodiumPhase(g);
  }

  /* ------------------------------------------------------------------------
     FASE 0: Duelo & Veto
     ------------------------------------------------------------------------ */
  function renderMatchupPhase(g) {
    const r = g.round;
    const pA = g.players[r.duelistA];
    const pB = g.players[r.duelistB];
    const mg = r.minigame;
    const cat = getCategoryMeta(mg.categoria);

    dom.matchupVs.innerHTML = `
      <div class="duelos-fighter-card fighter-a">
        <div class="duelos-avatar avatar-purple">${Hub.escapeHtml(getInitials(pA.name))}</div>
        <strong class="duelos-fighter-name">${Hub.escapeHtml(pA.name)}</strong>
        <span class="duelos-fighter-meta">🪙 ${pA.coins} moedas · ${pA.vetosLeft > 0 ? '1 veto' : '0 vetos'}</span>
      </div>
      <div class="duelos-vs-badge" aria-hidden="true">VS</div>
      <div class="duelos-fighter-card fighter-b">
        <div class="duelos-avatar avatar-lime">${Hub.escapeHtml(getInitials(pB.name))}</div>
        <strong class="duelos-fighter-name">${Hub.escapeHtml(pB.name)}</strong>
        <span class="duelos-fighter-meta">🪙 ${pB.coins} moedas · ${pB.vetosLeft > 0 ? '1 veto' : '0 vetos'}</span>
      </div>
    `;

    dom.matchupCatBadge.textContent = `${cat.icon} ${cat.label}`;
    dom.matchupCatBadge.className = `badge ${cat.cls}`;
    dom.matchupDuration.textContent = `⏱ ${mg.duracao_seg}s`;
    dom.matchupName.textContent = mg.nome;
    const extraMeta = [mg.espaco ? `📍 ${mg.espaco}` : '', mg.nota_seguranca ? `🛡️ ${mg.nota_seguranca}` : '']
      .filter(Boolean)
      .join(' · ');
    dom.matchupPreview.textContent = extraMeta
      ? `${mg.regras[0] || ''} (${extraMeta})`
      : (mg.regras[0] || '');

    dom.btnVetoA.textContent =
      pA.vetosLeft > 0 ? `🚫 Veto ${pA.name} (1)` : `🚫 ${pA.name} (Sem veto)`;
    dom.btnVetoA.disabled = pA.vetosLeft <= 0;

    dom.btnVetoB.textContent =
      pB.vetosLeft > 0 ? `🚫 Veto ${pB.name} (1)` : `🚫 ${pB.name} (Sem veto)`;
    dom.btnVetoB.disabled = pB.vetosLeft <= 0;

    if (r.vetoedBy.length > 0) {
      dom.vetoStatus.textContent = `Minijogo trocado por veto de: ${r.vetoedBy.join(', ')}.`;
      dom.vetoStatus.classList.remove('hidden');
    } else {
      dom.vetoStatus.classList.add('hidden');
    }
  }

  function handleVeto(which) {
    const g = dState.game;
    if (!g || !g.round || g.phase !== 'matchup') return;
    const r = g.round;
    const playerIdx = which === 'A' ? r.duelistA : r.duelistB;
    const player = g.players[playerIdx];
    if (!player || player.vetosLeft <= 0) return;

    const oldId = r.minigame ? r.minigame.id : null;
    const nextMg = drawNextMinigame(oldId);
    if (!nextMg) return;

    player.vetosLeft -= 1;
    r.minigame = nextMg;
    r.vetoedBy.push(player.name);
    r.winType = nextMg.categoria === 'bluff' ? 'bluff' : 'skill';
    selectedWinType = r.winType;
    saveDuelosState();

    Hub.playTone(440, 0.14, 0, 'triangle', 0.15);
    Hub.vibrateDevice(60);
    Hub.showToast(`🚫 ${player.name} usou o veto! Novo minijogo: ${nextMg.nome}`, 'warn');
    renderDuelosGame();
  }

  /* ------------------------------------------------------------------------
     FASE 1: Apostas (Sequencial & Privada)
     ------------------------------------------------------------------------ */
  function renderBettingPhase(g) {
    const r = g.round;
    const totalBettors = r.bettorOrder.length;
    if (r.currentBettorPos >= totalBettors) {
      g.phase = 'referee';
      saveDuelosState();
      renderDuelosGame();
      return;
    }

    const bettorIdx = r.bettorOrder[r.currentBettorPos];
    const bettor = g.players[bettorIdx];
    const pA = g.players[r.duelistA];
    const pB = g.players[r.duelistB];

    dom.betProgress.textContent = `Apostador ${r.currentBettorPos + 1}/${totalBettors}`;
    dom.betHeading.textContent = `Aposta de ${bettor.name}`;

    if (!r.bettorRevealed) {
      dom.betGate.classList.remove('hidden');
      dom.betPanel.classList.add('hidden');
      dom.betGateName.textContent = bettor.name;
      return;
    }

    dom.betGate.classList.add('hidden');
    dom.betPanel.classList.remove('hidden');
    dom.bettorName.textContent = bettor.name;
    dom.bettorCoins.textContent = `🪙 ${bettor.coins} moedas`;
    dom.betMgName.textContent = r.minigame.nome;

    const isBroke = bettor.coins <= 0;
    dom.betAmountSection.classList.toggle('hidden', isBroke);
    dom.betBrokeNotice.classList.toggle('hidden', !isBroke);

    // Cartões frente-a-frente dos duelistas
    dom.betTargets.innerHTML = [
      { idx: r.duelistA, player: pA, cls: 'avatar-purple' },
      { idx: r.duelistB, player: pB, cls: 'avatar-lime' }
    ]
      .map(({ idx, player, cls }) => {
        const selected = currentBetDraft.targetIndex === idx;
        return `
          <button type="button" class="duelos-bet-target-card${selected ? ' is-selected' : ''}" data-bet-target="${idx}" ${isBroke ? 'disabled' : ''}>
            <div class="duelos-avatar ${cls}">${Hub.escapeHtml(getInitials(player.name))}</div>
            <strong>${Hub.escapeHtml(player.name)}</strong>
            <span class="muted small">🪙 ${player.coins} moedas</span>
            <span class="duelos-odds-pill">Odds x2.0</span>
          </button>
        `;
      })
      .join('');

    // Botões de valor de aposta (1, 2, 3 moedas)
    if (!isBroke) {
      const amounts = [1, 2, 3];
      dom.betAmounts.innerHTML = amounts
        .map((amt) => {
          const disabled = bettor.coins < amt;
          const selected = currentBetDraft.amount === amt;
          const isHighRisk = amt === 3;
          return `
            <button
              type="button"
              class="duelos-amt-btn${selected ? ' is-selected' : ''}${isHighRisk ? ' is-high-risk' : ''}"
              data-bet-amount="${amt}"
              ${disabled ? 'disabled' : ''}
            >
              <span class="duelos-amt-val">🪙 ${amt}</span>
              <span class="duelos-amt-sub">${isHighRisk ? '🔥 Alto Risco' : `Ganha +${amt * 2}`}</span>
            </button>
          `;
        })
        .join('');

      if (currentBetDraft.targetIndex !== null && currentBetDraft.amount) {
        const targetPlayer = g.players[currentBetDraft.targetIndex];
        dom.betPayoutPreview.innerHTML = `Se <strong>${Hub.escapeHtml(targetPlayer.name)}</strong> vencer: recebes <strong>+${currentBetDraft.amount * 2} moedas</strong> (lucro líquido +${currentBetDraft.amount}).`;
      } else {
        dom.betPayoutPreview.textContent = 'Escolhe um duelista e o valor da aposta para confirmar.';
      }

      dom.btnConfirmBet.disabled = !(
        currentBetDraft.targetIndex !== null &&
        currentBetDraft.amount >= 1 &&
        currentBetDraft.amount <= bettor.coins
      );
      dom.btnConfirmBet.textContent = '✅ Confirmar Aposta';
    } else {
      dom.btnConfirmBet.disabled = false;
      dom.btnConfirmBet.textContent = '➡ Continuar sem Apostar';
    }
  }

  function confirmCurrentBet() {
    const g = dState.game;
    if (!g || !g.round || g.phase !== 'betting') return;
    const r = g.round;
    const bettorIdx = r.bettorOrder[r.currentBettorPos];
    const bettor = g.players[bettorIdx];

    if (bettor.coins > 0) {
      if (currentBetDraft.targetIndex === null || !currentBetDraft.amount) return;
      r.bets.push({
        bettorIndex: bettorIdx,
        targetIndex: currentBetDraft.targetIndex,
        amount: Math.min(currentBetDraft.amount, bettor.coins)
      });
    } else {
      r.bets.push({
        bettorIndex: bettorIdx,
        targetIndex: null,
        amount: 0
      });
    }

    Hub.playTone(587.33, 0.1, 0, 'sine', 0.14);
    Hub.vibrateDevice(40);

    r.currentBettorPos += 1;
    r.bettorRevealed = false;
    currentBetDraft = { targetIndex: null, amount: null };

    if (r.currentBettorPos >= r.bettorOrder.length) {
      g.phase = 'referee';
      Hub.showToast('💰 Todas as apostas fechadas! Entrega o telemóvel ao árbitro.', 'success');
    }
    saveDuelosState();
    renderDuelosGame();
  }

  /* ------------------------------------------------------------------------
     FASE 2: Árbitro & Ferramentas Interativas dos 20 Minijogos
     ------------------------------------------------------------------------ */
  function renderRefereePhase(g) {
    const r = g.round;
    const mg = r.minigame;
    const pA = g.players[r.duelistA];
    const pB = g.players[r.duelistB];
    const cat = getCategoryMeta(mg.categoria);

    dom.refCatBadge.textContent = `${cat.icon} ${cat.label}`;
    dom.refCatBadge.className = `badge ${cat.cls}`;
    dom.refDuration.textContent = `⏱ ${mg.duracao_seg}s`;
    dom.refTitle.textContent = mg.nome;

    const betsOnA = r.bets.filter((b) => b.targetIndex === r.duelistA && b.amount > 0).length;
    const betsOnB = r.bets.filter((b) => b.targetIndex === r.duelistB && b.amount > 0).length;

    dom.refDuelists.innerHTML = `
      <div class="duelos-ref-fighter">
        <div class="duelos-avatar avatar-purple sm">${Hub.escapeHtml(getInitials(pA.name))}</div>
        <div>
          <strong>${Hub.escapeHtml(pA.name)}</strong>
          <span class="muted small">${betsOnA} ${betsOnA === 1 ? 'aposta' : 'apostas'} recebida${betsOnA === 1 ? '' : 's'}</span>
        </div>
      </div>
      <div class="duelos-ref-fighter">
        <div class="duelos-avatar avatar-lime sm">${Hub.escapeHtml(getInitials(pB.name))}</div>
        <div>
          <strong>${Hub.escapeHtml(pB.name)}</strong>
          <span class="muted small">${betsOnB} ${betsOnB === 1 ? 'aposta' : 'apostas'} recebida${betsOnB === 1 ? '' : 's'}</span>
        </div>
      </div>
    `;

    const rulesHtml = (mg.regras || [])
      .map((step) => `<li>${Hub.escapeHtml(step)}</li>`)
      .join('');
    const metaParts = [];
    if (mg.espaco) metaParts.push(`📍 Espaço: ${Hub.escapeHtml(mg.espaco)}`);
    if (mg.nota_seguranca) metaParts.push(`🛡️ Segurança: ${Hub.escapeHtml(mg.nota_seguranca)}`);
    const metaHtml = metaParts.length
      ? `<li class="muted small" style="list-style:none; margin-top:4px;">${metaParts.join(' · ')}</li>`
      : '';
    dom.refRules.innerHTML = rulesHtml + metaHtml;

    dom.btnWinA.textContent = `🏆 ${pA.name} Venceu`;
    dom.btnWinB.textContent = `🏆 ${pB.name} Venceu`;

    // Sincronizar pills Skill / Bluff
    selectedWinType = r.winType || (mg.categoria === 'bluff' ? 'bluff' : 'skill');
    dom.winTypePills.querySelectorAll('[data-win-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.winType === selectedWinType);
    });

    if (r.toolOpened) {
      dom.btnOpenTool.classList.add('hidden');
      dom.toolStage.classList.remove('hidden');
      mountMinigameTool(mg, pA, pB);
    } else {
      dom.btnOpenTool.classList.remove('hidden');
      dom.toolStage.classList.add('hidden');
      dom.toolStage.innerHTML = '';
    }
  }

  /* ------------------------------------------------------------------------
     Fábrica das 20 Ferramentas Interativas
     ------------------------------------------------------------------------ */
  function generateMathProblem() {
    const mode = Math.floor(Math.random() * 4);
    if (mode === 0) {
      const a = Math.floor(Math.random() * 14) + 6;
      const b = Math.floor(Math.random() * 7) + 3;
      const c = Math.floor(Math.random() * 18) + 4;
      return { expr: `${a} × ${b} + ${c}`, answer: a * b + c };
    }
    if (mode === 1) {
      const a = Math.floor(Math.random() * 12) + 8;
      const b = Math.floor(Math.random() * 6) + 3;
      const c = Math.floor(Math.random() * 15) + 5;
      return { expr: `${a} × ${b} − ${c}`, answer: a * b - c };
    }
    if (mode === 2) {
      const divisor = Math.floor(Math.random() * 7) + 3;
      const quotient = Math.floor(Math.random() * 14) + 5;
      const extra = Math.floor(Math.random() * 25) + 7;
      return { expr: `${divisor * quotient} ÷ ${divisor} + ${extra}`, answer: quotient + extra };
    }
    const a = Math.floor(Math.random() * 45) + 25;
    const b = Math.floor(Math.random() * 35) + 15;
    const c = Math.floor(Math.random() * 22) + 8;
    return { expr: `${a} + ${b} − ${c}`, answer: a + b - c };
  }

  function mountMinigameTool(mg, pA, pB) {
    clearToolTimers();
    const stage = dom.toolStage;
    const type = mg.tipo_ferramenta;

    // 1. AS DA MATEMÁTICA
    if (type === 'math_wiz') {
      let current = generateMathProblem();
      const render = (revealed = false) => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🧮 Conta Rápida</span>
            <div class="duelos-tool-big">${Hub.escapeHtml(current.expr)}</div>
            <div class="duelos-tool-answer${revealed ? '' : ' is-hidden'}">
              Resposta: <strong>${current.answer}</strong>
            </div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="tool-math-reveal">${revealed ? '🙈 Ocultar' : '👁 Revelar Resposta'}</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-math-next">🔄 Nova Conta</button>
            </div>
          </div>
        `;
        $('tool-math-reveal').addEventListener('click', () => render(!revealed));
        $('tool-math-next').addEventListener('click', () => {
          current = generateMathProblem();
          Hub.playTone(523.25, 0.08, 0, 'sine', 0.12);
          render(false);
        });
      };
      render(false);
      return;
    }

    // 2. CONTAGEM SILENCIOSA (Temporizador Oculto)
    if (type === 'silent_count') {
      let running = false;
      let startTs = 0;
      let elapsed = null;
      let revealed = false;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">⏱ Temporizador Oculto</span>
            <div class="duelos-hidden-timer${running ? ' is-pulsing' : ''}">
              ${
                running
                  ? '⏳ A contar em segredo...'
                  : elapsed === null
                    ? 'Pronto para iniciar'
                    : revealed
                      ? `${elapsed.toFixed(2)}s`
                      : '🔒 Tempo parado! (Oculto)'
              }
            </div>
            <div class="duelos-tool-actions">
              ${
                !running
                  ? `<button type="button" class="btn btn-lime btn-sm" id="tool-sc-start">▶ Iniciar</button>`
                  : `<button type="button" class="btn btn-danger-soft btn-sm" id="tool-sc-stop">⏹ Parar Agora</button>`
              }
              ${
                !running && elapsed !== null
                  ? `<button type="button" class="btn btn-duelos btn-sm" id="tool-sc-reveal">${revealed ? '🙈 Ocultar' : '👁 Revelar Tempo'}</button>`
                  : ''
              }
            </div>
          </div>
        `;
        const btnStart = $('tool-sc-start');
        const btnStop = $('tool-sc-stop');
        const btnReveal = $('tool-sc-reveal');
        if (btnStart) {
          btnStart.addEventListener('click', () => {
            running = true;
            elapsed = null;
            revealed = false;
            startTs = performance.now();
            Hub.playTone(523.25, 0.1, 0, 'sine', 0.14);
            render();
          });
        }
        if (btnStop) {
          btnStop.addEventListener('click', () => {
            running = false;
            elapsed = (performance.now() - startTs) / 1000;
            Hub.playTone(392, 0.16, 0, 'triangle', 0.16);
            Hub.vibrateDevice(70);
            render();
          });
        }
        if (btnReveal) {
          btnReveal.addEventListener('click', () => {
            revealed = !revealed;
            render();
          });
        }
      };
      render();
      return;
    }

    // 3. ALVO EXATO
    if (type === 'alvo_exato') {
      let target = Math.floor(Math.random() * 14) + 19; // 19..32
      let total = 0;
      let turn = 0; // 0 = A, 1 = B
      const render = () => {
        const busted = total > target;
        const hit = total === target;
        const activeName = turn === 0 ? pA.name : pB.name;
        const prevName = turn === 0 ? pB.name : pA.name;
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🎯 Alvo Exato: <strong>${target}</strong></span>
            <div class="duelos-tool-big${hit ? ' text-lime' : busted ? ' text-danger' : ''}">${total} / ${target}</div>
            <p class="muted small">
              ${
                hit
                  ? `🏆 <strong>${Hub.escapeHtml(prevName)}</strong> acertou no alvo exato!`
                  : busted
                    ? `💥 <strong>${Hub.escapeHtml(prevName)}</strong> rebentou o alvo!`
                    : `Vez de <strong>${Hub.escapeHtml(activeName)}</strong> somar:`
              }
            </p>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-duelos btn-sm" data-add="1" ${hit || busted ? 'disabled' : ''}>+1</button>
              <button type="button" class="btn btn-duelos btn-sm" data-add="2" ${hit || busted ? 'disabled' : ''}>+2</button>
              <button type="button" class="btn btn-duelos btn-sm" data-add="3" ${hit || busted ? 'disabled' : ''}>+3</button>
              <button type="button" class="btn btn-ghost btn-sm" id="tool-alvo-reset">🔄 Novo Alvo</button>
            </div>
          </div>
        `;
        stage.querySelectorAll('[data-add]').forEach((btn) => {
          btn.addEventListener('click', () => {
            total += Number(btn.dataset.add);
            turn = 1 - turn;
            Hub.playTone(440 + total * 8, 0.07, 0, 'sine', 0.12);
            render();
          });
        });
        $('tool-alvo-reset').addEventListener('click', () => {
          target = Math.floor(Math.random() * 14) + 19;
          total = 0;
          turn = 0;
          render();
        });
      };
      render();
      return;
    }

    // 4. ESTIMATIVA RELÂMPAGO
    if (type === 'estimativa') {
      let item = pickRandom(categoriasData.estimativas) || {
        pergunta: 'Quantos ossos tem o corpo humano?',
        resposta: '206 ossos'
      };
      const render = (revealed = false) => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">📏 Estimativa Relâmpago</span>
            <p class="duelos-tool-prompt">${Hub.escapeHtml(item.pergunta)}</p>
            <div class="duelos-tool-answer${revealed ? '' : ' is-hidden'}">
              Valor Real: <strong>${Hub.escapeHtml(item.resposta)}</strong>
            </div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="tool-est-rev">${revealed ? '🙈 Ocultar' : '👁 Revelar Valor'}</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-est-next">🔄 Outra Pergunta</button>
            </div>
          </div>
        `;
        $('tool-est-rev').addEventListener('click', () => render(!revealed));
        $('tool-est-next').addEventListener('click', () => {
          item = pickRandom(categoriasData.estimativas) || item;
          render(false);
        });
      };
      render(false);
      return;
    }

    // 5. PAR OU ÍMPAR MENTAL
    if (type === 'par_impar') {
      let current = generateMathProblem();
      const render = (revealed = false) => {
        const parity = Math.abs(current.answer) % 2 === 0 ? 'PAR' : 'ÍMPAR';
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">⚖️ ${Hub.escapeHtml(pA.name)} = PAR · ${Hub.escapeHtml(pB.name)} = ÍMPAR</span>
            <div class="duelos-tool-big">${Hub.escapeHtml(current.expr)}</div>
            <div class="duelos-tool-answer${revealed ? '' : ' is-hidden'}">
              Resultado: <strong>${current.answer} (${parity})</strong>
            </div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-lime btn-sm" id="tool-pi-rev">${revealed ? '🙈 Ocultar' : '👁 Revelar Par/Ímpar'}</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-pi-next">🔄 Nova Operação</button>
            </div>
          </div>
        `;
        $('tool-pi-rev').addEventListener('click', () => render(!revealed));
        $('tool-pi-next').addEventListener('click', () => {
          current = generateMathProblem();
          render(false);
        });
      };
      render(false);
      return;
    }

    // 6. FALHA NA MEMÓRIA (15 dígitos / 10 segundos)
    if (type === 'memory_digits') {
      const genDigits = () =>
        Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join('');
      let digits = genDigits();
      let phase = 'ready'; // 'ready' | 'showing' | 'hidden' | 'revealed'
      let timeLeft = 10;

      const formatDigits = (str) => `${str.slice(0, 5)}  ${str.slice(5, 10)}  ${str.slice(10, 15)}`;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🔢 15 Dígitos · 10 Segundos</span>
            <div class="duelos-digits-box${phase === 'showing' || phase === 'revealed' ? ' is-visible' : ''}">
              ${
                phase === 'ready'
                  ? 'Toca em «Mostrar 10s» quando ambos estiverem prontos'
                  : phase === 'showing'
                    ? formatDigits(digits)
                    : phase === 'hidden'
                      ? '🔒 Tempo esgotado! Escrevam ou ditem os dígitos.'
                      : formatDigits(digits)
              }
            </div>
            ${
              phase === 'showing'
                ? `<div class="duelos-countdown-bar"><div class="duelos-countdown-fill" style="width:${(timeLeft / 10) * 100}%"></div></div><p class="muted small">Oculta em <strong>${timeLeft}s</strong>...</p>`
                : ''
            }
            <div class="duelos-tool-actions">
              ${
                phase === 'ready'
                  ? `<button type="button" class="btn btn-lime btn-sm" id="tool-mem-start">▶ Mostrar 15 Dígitos (10s)</button>`
                  : ''
              }
              ${
                phase === 'hidden' || phase === 'revealed'
                  ? `<button type="button" class="btn btn-secondary btn-sm" id="tool-mem-rev">${phase === 'revealed' ? '🙈 Ocultar' : '👁 Revelar para Corrigir'}</button>`
                  : ''
              }
              <button type="button" class="btn btn-duelos btn-sm" id="tool-mem-new">🔄 Gerar Novos</button>
            </div>
          </div>
        `;
        const btnStart = $('tool-mem-start');
        const btnRev = $('tool-mem-rev');
        const btnNew = $('tool-mem-new');
        if (btnStart) {
          btnStart.addEventListener('click', () => {
            clearToolTimers();
            phase = 'showing';
            timeLeft = 10;
            Hub.playTone(587.33, 0.1, 0, 'sine', 0.14);
            render();
            registerInterval(() => {
              timeLeft -= 1;
              if (timeLeft <= 0) {
                clearToolTimers();
                phase = 'hidden';
                Hub.playTone(330, 0.25, 0, 'triangle', 0.18);
                Hub.vibrateDevice([80, 50, 80]);
              }
              render();
            }, 1000);
          });
        }
        if (btnRev) {
          btnRev.addEventListener('click', () => {
            phase = phase === 'revealed' ? 'hidden' : 'revealed';
            render();
          });
        }
        if (btnNew) {
          btnNew.addEventListener('click', () => {
            clearToolTimers();
            digits = genDigits();
            phase = 'ready';
            timeLeft = 10;
            render();
          });
        }
      };
      render();
      return;
    }

    // 7. O QUE MUDOU? (8 itens por 8s -> 1 alterado)
    if (type === 'what_changed') {
      const setupRound = () => {
        const pool = Hub.shuffleArray(
          pickRandom(categoriasData.conjuntos_memoria) || [
            '🍕 Pizza', '🎸 Guitarra', '🚀 Foguete', '🐙 Polvo',
            '⚡ Raio', '🌵 Cacto', '🎧 Fones', '🦊 Raposa', '🧭 Bússola', '🍩 Donut'
          ]
        );
        const initial = pool.slice(0, 8);
        const replacement = pool[8] || '⭐ Estrela';
        const changeIdx = Math.floor(Math.random() * 8);
        const changed = [...initial];
        const originalItem = changed[changeIdx];
        changed[changeIdx] = replacement;
        return { initial, changed, changeIdx, originalItem, replacement };
      };

      let data = setupRound();
      let phase = 'ready'; // 'ready' | 'memorize' | 'changed'
      let timeLeft = 8;
      let revealAnswer = false;

      const render = () => {
        const items = phase === 'changed' ? data.changed : data.initial;
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">👀 O Que Mudou? (8s)</span>
            ${
              phase === 'ready'
                ? `<p class="muted small">Mostra 8 elementos por 8 segundos e depois altera 1 deles.</p>`
                : `<div class="duelos-memory-grid">${items
                    .map(
                      (it, idx) =>
                        `<div class="duelos-mem-cell${revealAnswer && idx === data.changeIdx ? ' is-highlight' : ''}">${Hub.escapeHtml(it)}</div>`
                    )
                    .join('')}</div>`
            }
            ${
              phase === 'memorize'
                ? `<p class="muted small">Memorizem! Muda em <strong>${timeLeft}s</strong>...</p>`
                : ''
            }
            ${
              revealAnswer
                ? `<div class="duelos-tool-answer">Mudou: <strong>${Hub.escapeHtml(data.originalItem)}</strong> → <strong>${Hub.escapeHtml(data.replacement)}</strong></div>`
                : ''
            }
            <div class="duelos-tool-actions">
              ${
                phase === 'ready'
                  ? `<button type="button" class="btn btn-lime btn-sm" id="tool-wc-start">▶ Mostrar 8s</button>`
                  : ''
              }
              ${
                phase === 'changed'
                  ? `<button type="button" class="btn btn-secondary btn-sm" id="tool-wc-rev">${revealAnswer ? '🙈 Ocultar Resposta' : '👁 Revelar Alteração'}</button>`
                  : ''
              }
              <button type="button" class="btn btn-duelos btn-sm" id="tool-wc-new">🔄 Novo Conjunto</button>
            </div>
          </div>
        `;
        const bStart = $('tool-wc-start');
        const bRev = $('tool-wc-rev');
        const bNew = $('tool-wc-new');
        if (bStart) {
          bStart.addEventListener('click', () => {
            clearToolTimers();
            phase = 'memorize';
            timeLeft = 8;
            revealAnswer = false;
            render();
            registerInterval(() => {
              timeLeft -= 1;
              if (timeLeft <= 0) {
                clearToolTimers();
                phase = 'changed';
                Hub.playTone(659.25, 0.16, 0, 'sine', 0.15);
                Hub.vibrateDevice(70);
              }
              render();
            }, 1000);
          });
        }
        if (bRev) {
          bRev.addEventListener('click', () => {
            revealAnswer = !revealAnswer;
            render();
          });
        }
        if (bNew) {
          bNew.addEventListener('click', () => {
            clearToolTimers();
            data = setupRound();
            phase = 'ready';
            revealAnswer = false;
            render();
          });
        }
      };
      render();
      return;
    }

    // 8. SEQUÊNCIA INVERTIDA (6 palavras por 6s)
    if (type === 'reverse_seq') {
      const makeSeq = () => {
        const pool = pickRandom(categoriasData.conjuntos_memoria) || [
          'Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo', 'Laranja', 'Rosa', 'Dourado'
        ];
        return Hub.shuffleArray(pool).slice(0, 6);
      };
      let seq = makeSeq();
      let phase = 'ready'; // 'ready' | 'showing' | 'hidden' | 'answer'
      let timeLeft = 6;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🔁 Sequência Invertida (6s)</span>
            ${
              phase === 'showing'
                ? `<div class="duelos-seq-row">${seq.map((w) => `<span class="duelos-seq-chip">${Hub.escapeHtml(w)}</span>`).join('')}</div><p class="muted small">Oculta em <strong>${timeLeft}s</strong>...</p>`
                : phase === 'hidden'
                  ? `<p class="duelos-tool-prompt">🔒 Oculta! Recitem do fim para o início.</p>`
                  : phase === 'answer'
                    ? `<p class="muted small">Ordem invertida correta:</p><div class="duelos-seq-row">${[...seq].reverse().map((w) => `<span class="duelos-seq-chip is-lime">${Hub.escapeHtml(w)}</span>`).join('')}</div>`
                    : `<p class="muted small">6 elementos visíveis durante 6 segundos.</p>`
            }
            <div class="duelos-tool-actions">
              ${phase === 'ready' ? `<button type="button" class="btn btn-lime btn-sm" id="tool-rs-start">▶ Mostrar 6s</button>` : ''}
              ${phase === 'hidden' || phase === 'answer' ? `<button type="button" class="btn btn-secondary btn-sm" id="tool-rs-rev">${phase === 'answer' ? '🙈 Ocultar' : '👁 Ver Ordem Invertida'}</button>` : ''}
              <button type="button" class="btn btn-duelos btn-sm" id="tool-rs-new">🔄 Nova Sequência</button>
            </div>
          </div>
        `;
        const bStart = $('tool-rs-start');
        const bRev = $('tool-rs-rev');
        const bNew = $('tool-rs-new');
        if (bStart) {
          bStart.addEventListener('click', () => {
            clearToolTimers();
            phase = 'showing';
            timeLeft = 6;
            render();
            registerInterval(() => {
              timeLeft -= 1;
              if (timeLeft <= 0) {
                clearToolTimers();
                phase = 'hidden';
                Hub.playTone(392, 0.18, 0, 'triangle', 0.16);
              }
              render();
            }, 1000);
          });
        }
        if (bRev) {
          bRev.addEventListener('click', () => {
            phase = phase === 'answer' ? 'hidden' : 'answer';
            render();
          });
        }
        if (bNew) {
          bNew.addEventListener('click', () => {
            clearToolTimers();
            seq = makeSeq();
            phase = 'ready';
            render();
          });
        }
      };
      render();
      return;
    }

    // 9. CAÇA AO INTRUSO (Grelha 4x4 com 1 intruso)
    if (type === 'spot_intruder') {
      const pairs = [
        ['😀', '😃'], ['🍀', '☘️'], ['🦊', '🐱'], ['🍎', '🍅'],
        ['⚽', '🏐'], ['🌙', '🍌'], ['💎', '🔷'], ['🐝', '🐞']
      ];
      const genGrid = () => {
        const [base, intruder] = pickRandom(pairs);
        const pos = Math.floor(Math.random() * 16);
        const cells = Array.from({ length: 16 }, (_, i) => (i === pos ? intruder : base));
        return { cells, pos, intruder };
      };
      let grid = genGrid();
      let revealed = false;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🔍 Caça ao Intruso (4×4)</span>
            <div class="duelos-intruder-grid">
              ${grid.cells
                .map(
                  (emoji, i) =>
                    `<div class="duelos-intruder-cell${revealed && i === grid.pos ? ' is-highlight' : ''}">${emoji}</div>`
                )
                .join('')}
            </div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="tool-int-rev">${revealed ? '🙈 Ocultar' : '👁 Revelar Intruso'}</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-int-new">🔄 Nova Grelha</button>
            </div>
          </div>
        `;
        $('tool-int-rev').addEventListener('click', () => {
          revealed = !revealed;
          render();
        });
        $('tool-int-new').addEventListener('click', () => {
          grid = genGrid();
          revealed = false;
          render();
        });
      };
      render();
      return;
    }

    // 10, 16, 18. FERRAMENTAS DE TURNO RÁPIDO (Eco 5s, Ping-Pong 3s, Associação 2s)
    if (type === 'echo_5s' || type === 'ping_pong' || type === 'chain_assoc') {
      const turnSeconds = type === 'echo_5s' ? 5 : type === 'ping_pong' ? 3 : 2;
      const sourceArr =
        type === 'ping_pong' ? categoriasData.ping_pong : categoriasData.associacao;
      let prompt = pickRandom(sourceArr) || 'Praia';
      let activeTurn = 0; // 0 = A, 1 = B
      let remainingMs = turnSeconds * 1000;
      let running = false;
      let expired = false;

      const startTurnTimer = () => {
        clearToolTimers();
        running = true;
        expired = false;
        remainingMs = turnSeconds * 1000;
        const endTs = Date.now() + remainingMs;
        registerInterval(() => {
          remainingMs = Math.max(0, endTs - Date.now());
          if (remainingMs <= 0) {
            clearToolTimers();
            running = false;
            expired = true;
            Hub.playTone(220, 0.3, 0, 'sawtooth', 0.16);
            Hub.vibrateDevice([120, 60, 120]);
          }
          render();
        }, 100);
        render();
      };

      const render = () => {
        const who = activeTurn === 0 ? pA.name : pB.name;
        const label =
          type === 'ping_pong'
            ? '🏓 Categoria'
            : type === 'echo_5s'
              ? '🗣️ Palavra Inicial (Eco 5s)'
              : '🔗 Palavra Inicial (2s)';
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">${label}</span>
            <p class="duelos-tool-prompt"><strong>${Hub.escapeHtml(prompt)}</strong></p>
            <div class="duelos-tool-big${expired ? ' text-danger' : ''}">${(remainingMs / 1000).toFixed(1)}s</div>
            <p class="muted small">
              ${expired ? `⏰ Tempo esgotado para <strong>${Hub.escapeHtml(who)}</strong>!` : `Turno de <strong>${Hub.escapeHtml(who)}</strong>`}
            </p>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-lime btn-sm" id="tool-turn-swap">
                ${running ? `⚡ Passar Turno (${turnSeconds}s)` : `▶ Iniciar (${turnSeconds}s)`}
              </button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-turn-new">🔄 Novo Tema</button>
            </div>
          </div>
        `;
        $('tool-turn-swap').addEventListener('click', () => {
          if (running) activeTurn = 1 - activeTurn;
          Hub.playTone(620, 0.06, 0, 'sine', 0.12);
          startTurnTimer();
        });
        $('tool-turn-new').addEventListener('click', () => {
          clearToolTimers();
          running = false;
          expired = false;
          remainingMs = turnSeconds * 1000;
          prompt = pickRandom(sourceArr) || prompt;
          render();
        });
      };
      render();
      return;
    }

    // 15. MENTIROSO DO CRONÓMETRO (10.00s Oculto para A e B)
    if (type === 'blind_10s') {
      let runningFor = null; // null | 'A' | 'B'
      let startTs = 0;
      let timeA = null;
      let timeB = null;

      const render = () => {
        let comparisonHtml = '';
        if (timeA !== null && timeB !== null) {
          const diffA = Math.abs(timeA - 10);
          const diffB = Math.abs(timeB - 10);
          const closer = diffA < diffB ? pA.name : diffB < diffA ? pB.name : 'Empate exato';
          comparisonHtml = `
            <div class="duelos-tool-answer">
              ${Hub.escapeHtml(pA.name)}: <strong>${timeA.toFixed(2)}s</strong> (erro ${diffA.toFixed(2)}s)<br/>
              ${Hub.escapeHtml(pB.name)}: <strong>${timeB.toFixed(2)}s</strong> (erro ${diffB.toFixed(2)}s)<br/>
              🎯 Mais próximo dos 10,00s: <strong>${Hub.escapeHtml(closer)}</strong>
            </div>
          `;
        }

        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">⏱ Alvo Oculto: 10,00 segundos</span>
            <div class="duelos-hidden-timer${runningFor ? ' is-pulsing' : ''}">
              ${
                runningFor
                  ? `⏳ A contar em segredo para ${Hub.escapeHtml(runningFor === 'A' ? pA.name : pB.name)}...`
                  : 'Pronto — escolhe quem conta os 10s'
              }
            </div>
            ${comparisonHtml}
            <div class="duelos-tool-actions">
              ${
                runningFor
                  ? `<button type="button" class="btn btn-danger-soft btn-sm" id="tool-b10-stop">⏹ STOP! Parar Agora</button>`
                  : `
                    <button type="button" class="btn btn-duelos btn-sm" id="tool-b10-a">▶ ${Hub.escapeHtml(pA.name)} ${timeA !== null ? `(${timeA.toFixed(2)}s)` : ''}</button>
                    <button type="button" class="btn btn-lime btn-sm" id="tool-b10-b">▶ ${Hub.escapeHtml(pB.name)} ${timeB !== null ? `(${timeB.toFixed(2)}s)` : ''}</button>
                  `
              }
            </div>
          </div>
        `;
        const bA = $('tool-b10-a');
        const bB = $('tool-b10-b');
        const bStop = $('tool-b10-stop');
        if (bA) {
          bA.addEventListener('click', () => {
            runningFor = 'A';
            startTs = performance.now();
            Hub.playTone(523.25, 0.1, 0, 'sine', 0.14);
            render();
          });
        }
        if (bB) {
          bB.addEventListener('click', () => {
            runningFor = 'B';
            startTs = performance.now();
            Hub.playTone(523.25, 0.1, 0, 'sine', 0.14);
            render();
          });
        }
        if (bStop) {
          bStop.addEventListener('click', () => {
            const elapsed = (performance.now() - startTs) / 1000;
            if (runningFor === 'A') timeA = elapsed;
            else timeB = elapsed;
            runningFor = null;
            Hub.playTone(392, 0.18, 0, 'triangle', 0.16);
            Hub.vibrateDevice(70);
            render();
          });
        }
      };
      render();
      return;
    }

    // 13. LEILÃO DE PALAVRAS (Tema + 15s + Contador)
    if (type === 'word_auction') {
      let topic = pickRandom(categoriasData.leilao) || 'Capitais europeias';
      let bid = 5;
      let count = 0;
      let timeLeft = 15;
      let running = false;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🔨 Leilão de Palavras (15s)</span>
            <p class="duelos-tool-prompt"><strong>${Hub.escapeHtml(topic)}</strong></p>
            <div class="duelos-auction-row">
              <span>Licitação: <strong>${bid}</strong></span>
              <span>Acertos: <strong class="${count >= bid ? 'text-lime' : ''}">${count}</strong></span>
              <span>Tempo: <strong>${timeLeft}s</strong></span>
            </div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="tool-auc-bid-minus">Licitação −</button>
              <button type="button" class="btn btn-secondary btn-sm" id="tool-auc-bid-plus">Licitação +</button>
              <button type="button" class="btn btn-lime btn-sm" id="tool-auc-start">${running ? '⏹ Parar' : '▶ Iniciar 15s'}</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-auc-hit">+1 Palavra</button>
              <button type="button" class="btn btn-ghost btn-sm" id="tool-auc-new">🔄 Novo Tema</button>
            </div>
          </div>
        `;
        $('tool-auc-bid-minus').addEventListener('click', () => {
          bid = Math.max(1, bid - 1);
          render();
        });
        $('tool-auc-bid-plus').addEventListener('click', () => {
          bid = Math.min(25, bid + 1);
          render();
        });
        $('tool-auc-hit').addEventListener('click', () => {
          count += 1;
          Hub.playTone(587.33, 0.06, 0, 'sine', 0.12);
          render();
        });
        $('tool-auc-start').addEventListener('click', () => {
          if (running) {
            clearToolTimers();
            running = false;
            render();
            return;
          }
          clearToolTimers();
          running = true;
          count = 0;
          timeLeft = 15;
          render();
          registerInterval(() => {
            timeLeft -= 1;
            if (timeLeft <= 0) {
              clearToolTimers();
              running = false;
              Hub.playTone(261.63, 0.3, 0, 'sawtooth', 0.16);
              Hub.vibrateDevice([100, 60, 100]);
            }
            render();
          }, 1000);
        });
        $('tool-auc-new').addEventListener('click', () => {
          clearToolTimers();
          running = false;
          count = 0;
          timeLeft = 15;
          topic = pickRandom(categoriasData.leilao) || topic;
          render();
        });
      };
      render();
      return;
    }

    // 12. O PROFETA (Placar de 2 rondas de mind games)
    if (type === 'prophet') {
      const ideas = [
        'Esconde uma moeda (ou objeto pequeno) numa das mãos atrás das costas.',
        'Escolhe em segredo 1, 2 ou 3 dedos atrás das costas — o rival tenta ler o número.',
        'Diz «Esquerda» ou «Direita» e olha nos olhos do rival — ele tem de adivinhar se vais fazer o que disseste!'
      ];
      let idea = pickRandom(ideas);
      let scoreA = 0;
      let scoreB = 0;
      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🔮 O Profeta — 2 Rondas</span>
            <p class="duelos-tool-prompt">${Hub.escapeHtml(idea)}</p>
            <div class="duelos-auction-row">
              <span>${Hub.escapeHtml(pA.name)}: <strong>${scoreA}</strong></span>
              <span>${Hub.escapeHtml(pB.name)}: <strong>${scoreB}</strong></span>
            </div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-duelos btn-sm" id="tool-pro-a">+1 ${Hub.escapeHtml(pA.name)}</button>
              <button type="button" class="btn btn-lime btn-sm" id="tool-pro-b">+1 ${Hub.escapeHtml(pB.name)}</button>
              <button type="button" class="btn btn-ghost btn-sm" id="tool-pro-new">🔄 Outra Dinâmica</button>
            </div>
          </div>
        `;
        $('tool-pro-a').addEventListener('click', () => {
          scoreA += 1;
          render();
        });
        $('tool-pro-b').addEventListener('click', () => {
          scoreB += 1;
          render();
        });
        $('tool-pro-new').addEventListener('click', () => {
          idea = pickRandom(ideas);
          render();
        });
      };
      render();
      return;
    }

    // 17. LETRA PROIBIDA (Letra + 20s + Perguntas)
    if (type === 'forbidden_letter') {
      const letters = ['A', 'E', 'O', 'S', 'R', 'M', 'P', 'C', 'T'];
      let letter = pickRandom(letters);
      let question = pickRandom(categoriasData.perguntas_letra_proibida) || 'O que comeste ontem ao jantar?';
      let timeLeft = 20;
      let running = false;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🚫 Letra Proibida (20s)</span>
            <div class="duelos-tool-big text-danger">${letter}</div>
            <p class="muted small">Pergunta sugerida: <strong>${Hub.escapeHtml(question)}</strong></p>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-lime btn-sm" id="tool-fl-timer">${running ? `⏱ ${timeLeft}s (Parar)` : `▶ Cronómetro 20s (${timeLeft}s)`}</button>
              <button type="button" class="btn btn-secondary btn-sm" id="tool-fl-q">💬 Nova Pergunta</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-fl-l">🔄 Nova Letra</button>
            </div>
          </div>
        `;
        $('tool-fl-timer').addEventListener('click', () => {
          if (running) {
            clearToolTimers();
            running = false;
            render();
            return;
          }
          clearToolTimers();
          running = true;
          timeLeft = 20;
          render();
          registerInterval(() => {
            timeLeft -= 1;
            if (timeLeft <= 0) {
              clearToolTimers();
              running = false;
              Hub.playTone(261.63, 0.3, 0, 'sawtooth', 0.16);
            }
            render();
          }, 1000);
        });
        $('tool-fl-q').addEventListener('click', () => {
          question = pickRandom(categoriasData.perguntas_letra_proibida) || question;
          render();
        });
        $('tool-fl-l').addEventListener('click', () => {
          letter = pickRandom(letters);
          render();
        });
      };
      render();
      return;
    }

    // 19. ABREVIATURA / ACRÓNIMO (3 letras + 15s)
    if (type === 'acronym') {
      const alphabet = 'ABCDEFGHILMNOPQRSTUVZ';
      const genSigla = () =>
        Array.from({ length: 3 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('.');
      let sigla = genSigla();
      let timeLeft = 15;
      let running = false;

      const render = () => {
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">🔤 Acrónimo (15s)</span>
            <div class="duelos-tool-big">${sigla}</div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-lime btn-sm" id="tool-ac-timer">${running ? `⏱ ${timeLeft}s (Parar)` : `▶ Iniciar 15s`}</button>
              <button type="button" class="btn btn-duelos btn-sm" id="tool-ac-new">🔄 Nova Sigla</button>
            </div>
          </div>
        `;
        $('tool-ac-timer').addEventListener('click', () => {
          if (running) {
            clearToolTimers();
            running = false;
            render();
            return;
          }
          clearToolTimers();
          running = true;
          timeLeft = 15;
          render();
          registerInterval(() => {
            timeLeft -= 1;
            if (timeLeft <= 0) {
              clearToolTimers();
              running = false;
              Hub.playTone(261.63, 0.3, 0, 'sawtooth', 0.16);
            }
            render();
          }, 1000);
        });
        $('tool-ac-new').addEventListener('click', () => {
          clearToolTimers();
          running = false;
          timeLeft = 15;
          sigla = genSigla();
          render();
        });
      };
      render();
      return;
    }

    // 21. MINIJOGOS FÍSICOS / MESA (Cronómetro configurável pela duração do minijogo)
    if (type === 'fisico_timer') {
      const defaultSec = Number(mg.duracao_seg) || 30;
      let remainingMs = defaultSec * 1000;
      let running = false;

      const renderPhysicalTimer = () => {
        const expired = remainingMs <= 0;
        const safetyLine = [
          mg.espaco ? `📍 ${mg.espaco}` : '',
          mg.nota_seguranca ? `🛡️ ${mg.nota_seguranca}` : ''
        ]
          .filter(Boolean)
          .join(' · ');
        stage.innerHTML = `
          <div class="duelos-tool-box">
            <span class="duelos-tool-label">💪 Cronómetro do Duelo (${defaultSec}s)</span>
            ${safetyLine ? `<p class="muted small" style="margin:4px 0 8px;">${Hub.escapeHtml(safetyLine)}</p>` : ''}
            <div class="duelos-tool-big${expired ? ' text-danger' : ''}">${(remainingMs / 1000).toFixed(1)}s</div>
            <div class="duelos-tool-actions">
              <button type="button" class="btn btn-lime btn-sm" id="tool-phys-start">${running ? '⏸ Pausar' : expired ? '🔄 Reiniciar' : '▶ Iniciar'}</button>
              <button type="button" class="btn btn-secondary btn-sm" id="tool-phys-reset">↺ Repor ${defaultSec}s</button>
            </div>
          </div>
        `;
        $('tool-phys-start').addEventListener('click', () => {
          if (running) {
            clearToolTimers();
            running = false;
            renderPhysicalTimer();
            return;
          }
          clearToolTimers();
          if (remainingMs <= 0) remainingMs = defaultSec * 1000;
          running = true;
          const endTs = Date.now() + remainingMs;
          renderPhysicalTimer();
          registerInterval(() => {
            remainingMs = Math.max(0, endTs - Date.now());
            if (remainingMs <= 0) {
              clearToolTimers();
              running = false;
              Hub.playTone(220, 0.32, 0, 'sawtooth', 0.16);
              Hub.vibrateDevice([100, 60, 120]);
            }
            renderPhysicalTimer();
          }, 100);
        });
        $('tool-phys-reset').addEventListener('click', () => {
          clearToolTimers();
          running = false;
          remainingMs = defaultSec * 1000;
          renderPhysicalTimer();
        });
      };
      renderPhysicalTimer();
      return;
    }

    // 11, 14, 20. TEMPORIZADOR + PROMPT (2 Verdades 1 Mentira, Higher-Lower Social, 5 Segundos)
    const defaultSec = type === 'five_seconds' ? 5 : type === 'higher_lower' ? 30 : 15;
    const promptPool =
      type === 'five_seconds'
        ? categoriasData.cinco_segundos
        : type === 'higher_lower'
          ? categoriasData.debates_sociais
          : ['Prepara 2 verdades reais e 1 mentira convincente em 15 segundos!'];
    let promptText = pickRandom(promptPool) || 'Começa o cronómetro!';
    let remainingMs = defaultSec * 1000;
    let running = false;

    const renderGenericTimer = () => {
      const expired = remainingMs <= 0;
      stage.innerHTML = `
        <div class="duelos-tool-box">
          <span class="duelos-tool-label">⏱ Cronómetro (${defaultSec}s)</span>
          <p class="duelos-tool-prompt"><strong>${Hub.escapeHtml(promptText)}</strong></p>
          <div class="duelos-tool-big${expired ? ' text-danger' : ''}">${(remainingMs / 1000).toFixed(1)}s</div>
          <div class="duelos-tool-actions">
            <button type="button" class="btn btn-lime btn-sm" id="tool-gen-start">${running ? '⏹ Parar' : `▶ Iniciar ${defaultSec}s`}</button>
            ${promptPool.length > 1 ? `<button type="button" class="btn btn-duelos btn-sm" id="tool-gen-new">🔄 Novo Desafio</button>` : ''}
          </div>
        </div>
      `;
      $('tool-gen-start').addEventListener('click', () => {
        if (running) {
          clearToolTimers();
          running = false;
          renderGenericTimer();
          return;
        }
        clearToolTimers();
        running = true;
        remainingMs = defaultSec * 1000;
        const endTs = Date.now() + remainingMs;
        renderGenericTimer();
        registerInterval(() => {
          remainingMs = Math.max(0, endTs - Date.now());
          if (remainingMs <= 0) {
            clearToolTimers();
            running = false;
            Hub.playTone(220, 0.32, 0, 'sawtooth', 0.16);
            Hub.vibrateDevice([100, 60, 120]);
          }
          renderGenericTimer();
        }, 100);
      });
      const bNew = $('tool-gen-new');
      if (bNew) {
        bNew.addEventListener('click', () => {
          clearToolTimers();
          running = false;
          remainingMs = defaultSec * 1000;
          promptText = pickRandom(promptPool) || promptText;
          renderGenericTimer();
        });
      }
    };
    renderGenericTimer();
  }

  /* ------------------------------------------------------------------------
     Liquidação da Ronda (Moedas + Goles + Registo no Histórico do Jogo)
     ------------------------------------------------------------------------ */
  function resolveDuel(winnerSide) {
    const g = dState.game;
    if (!g || !g.round || g.phase !== 'referee') return;

    clearToolTimers();
    const r = g.round;
    const winnerIndex = winnerSide === 'A' ? r.duelistA : r.duelistB;
    const loserIndex = winnerSide === 'A' ? r.duelistB : r.duelistA;

    const winner = g.players[winnerIndex];
    const loser = g.players[loserIndex];

    winner.duelsPlayed += 1;
    loser.duelsPlayed += 1;
    winner.duelWins += 1;

    const partyMode = Boolean(g.config.partyMode);
    const payoutRows = [];

    // Duelista vencedor
    payoutRows.push({
      playerIndex: winnerIndex,
      role: 'Vencedor do Duelo',
      coinDelta: 0,
      payoutGross: 0,
      sipsAdded: 0,
      status: 'duel-win'
    });

    // Duelista perdedor
    const loserSips = partyMode ? 1 : 0;
    if (loserSips > 0) loser.sips += loserSips;
    payoutRows.push({
      playerIndex: loserIndex,
      role: 'Perdeu o Duelo',
      coinDelta: 0,
      payoutGross: 0,
      sipsAdded: loserSips,
      status: 'duel-loss'
    });

    // Apostadores
    r.bets.forEach((bet) => {
      const bettor = g.players[bet.bettorIndex];
      if (!bettor) return;

      if (!bet.amount || bet.targetIndex === null) {
        payoutRows.push({
          playerIndex: bet.bettorIndex,
          role: 'Sem aposta',
          coinDelta: 0,
          payoutGross: 0,
          sipsAdded: 0,
          status: 'skip'
        });
        return;
      }

      const wonBet = bet.targetIndex === winnerIndex;
      if (wonBet) {
        // Apostou X e ganha +X*2 (lucro líquido +X sobre o saldo)
        const gross = bet.amount * 2;
        bettor.coins += bet.amount;
        bettor.betsWon += 1;
        payoutRows.push({
          playerIndex: bet.bettorIndex,
          role: `Apostou ${bet.amount} em ${winner.name}`,
          coinDelta: bet.amount,
          payoutGross: gross,
          sipsAdded: 0,
          status: 'bet-win'
        });
      } else {
        bettor.coins = Math.max(0, bettor.coins - bet.amount);
        bettor.betsLost += 1;
        const sipsAdded = partyMode ? 1 : 0;
        if (sipsAdded > 0) bettor.sips += sipsAdded;
        payoutRows.push({
          playerIndex: bet.bettorIndex,
          role: `Apostou ${bet.amount} em ${loser.name}`,
          coinDelta: -bet.amount,
          payoutGross: 0,
          sipsAdded,
          status: 'bet-loss'
        });
      }
    });

    r.winnerIndex = winnerIndex;
    r.winType = selectedWinType;
    r.settlement = {
      winnerIndex,
      loserIndex,
      winType: selectedWinType,
      rows: payoutRows
    };

    g.history.push({
      round: g.currentRound,
      minigameName: r.minigame.nome,
      categoria: r.minigame.categoria,
      winnerName: winner.name,
      loserName: loser.name,
      winType: selectedWinType
    });

    g.phase = 'summary';
    saveDuelosState();

    Hub.playSuccessSound();
    Hub.vibrateDevice([70, 50, 120]);
    renderDuelosGame();
  }

  /* ------------------------------------------------------------------------
     FASE 3: Resumo da Ronda
     ------------------------------------------------------------------------ */
  function renderSummaryPhase(g) {
    const r = g.round;
    const s = r.settlement;
    if (!s) return;

    const winner = g.players[s.winnerIndex];
    const winTypeLabel = s.winType === 'bluff' ? '🎭 Bluff / Leitura Social' : '🎯 Skill / Habilidade';

    dom.sumWinnerBadge.textContent = `Ronda ${g.currentRound} Concluída`;
    dom.sumWinnerName.textContent = `🏆 ${winner.name} venceu!`;
    dom.sumMeta.textContent = `${r.minigame.nome} · Vitória por ${winTypeLabel}`;

    dom.sumPayouts.innerHTML = s.rows
      .map((row) => {
        const p = g.players[row.playerIndex];
        let coinText = `🪙 ${p.coins}`;
        let deltaBadge = '';
        if (row.status === 'bet-win') {
          deltaBadge = `<span class="duelos-delta-win">+${row.payoutGross} 🪙 (lucro +${row.coinDelta})</span>`;
        } else if (row.status === 'bet-loss') {
          deltaBadge = `<span class="duelos-delta-loss">${row.coinDelta} 🪙</span>`;
        }
        const sipBadge =
          row.sipsAdded > 0 ? `<span class="duelos-delta-sip">+${row.sipsAdded} 🍺</span>` : '';

        return `
          <div class="duelos-payout-row is-${row.status}">
            <div class="duelos-payout-left">
              <strong>${Hub.escapeHtml(p.name)}</strong>
              <span class="muted small">${Hub.escapeHtml(row.role)}</span>
            </div>
            <div class="duelos-payout-right">
              ${deltaBadge}
              ${sipBadge}
              <span class="duelos-total-coins">${coinText}</span>
            </div>
          </div>
        `;
      })
      .join('');

    const isLastRound = g.currentRound >= g.config.totalRounds;
    dom.btnNextRound.textContent = isLastRound ? '🏆 Ver Pódio Final' : '▶ Próximo Duelo';
  }

  /* ------------------------------------------------------------------------
     FASE 4: Pódio Final & Registo no Histórico Global
     ------------------------------------------------------------------------ */
  function finishGameToPodium() {
    const g = dState.game;
    if (!g) return;

    g.phase = 'podium';
    g.active = false;
    saveDuelosState();

    recordDuelosGlobalHistory(g);
    Hub.playVictoryFanfare();
    Hub.startConfetti();
    Hub.vibrateDevice([100, 70, 180]);
    renderDuelosGame();
  }

  function getSortedStandings(g) {
    return [...g.players].sort((a, b) => {
      if (b.coins !== a.coins) return b.coins - a.coins;
      if (b.duelWins !== a.duelWins) return b.duelWins - a.duelWins;
      return a.sips - b.sips;
    });
  }

  function renderPodiumPhase(g) {
    const standings = getSortedStandings(g);
    const champ = standings[0];
    const last = standings[standings.length - 1];
    const showSips = g.config.partyMode || g.config.cursesMode || g.players.some((p) => p.sips > 0);

    dom.podiumWinnerName.textContent = `👑 ${champ.name}`;
    dom.podiumSubtitle.textContent = `${champ.coins} moedas · ${champ.duelWins} ${champ.duelWins === 1 ? 'duelo ganho' : 'duelos ganhos'}${showSips ? ` · ${champ.sips} goles` : ''}`;

    // Modo Castigo
    if (g.config.punishmentMode && last) {
      dom.punishmentCard.classList.remove('hidden');
      dom.punishmentText.innerHTML = `<strong>${Hub.escapeHtml(last.name)}</strong> terminou em último (${last.coins} moedas) e tem de cumprir o castigo da mesa!`;
    } else {
      dom.punishmentCard.classList.add('hidden');
    }

    // Classificação
    const medals = ['🥇', '🥈', '🥉'];
    dom.podiumStandings.innerHTML = standings
      .map((p, idx) => {
        const isLastPunish = g.config.punishmentMode && idx === standings.length - 1;
        return `
          <div class="duelos-standing-row${idx === 0 ? ' is-first' : ''}${isLastPunish ? ' is-last' : ''}">
            <div class="duelos-standing-left">
              <span class="duelos-rank">${medals[idx] || `#${idx + 1}`}</span>
              <div>
                <strong>${Hub.escapeHtml(p.name)}</strong>
                <span class="muted small">${p.duelWins}V duelos · ${p.betsWon}✓/${p.betsLost}✗ apostas</span>
              </div>
            </div>
            <div class="duelos-standing-right">
              <span class="duelos-coin-pill">🪙 ${p.coins}</span>
              ${showSips ? `<span class="duelos-sip-pill">🍺 ${p.sips}</span>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    // Log dos duelos
    dom.podiumHistoryLog.innerHTML = g.history
      .map(
        (h) => `
        <div class="duelos-log-item">
          <span><strong>R${h.round}:</strong> ${Hub.escapeHtml(h.minigameName)}</span>
          <span class="muted small">🏆 ${Hub.escapeHtml(h.winnerName)} (${h.winType === 'bluff' ? '🎭 Bluff' : '🎯 Skill'})</span>
        </div>
      `
      )
      .join('');
  }

  function recordDuelosGlobalHistory(g) {
    if (g.historyRecorded) return;
    g.historyRecorded = true;
    saveDuelosState();

    const standings = getSortedStandings(g);
    const champ = standings[0];
    if (!champ) return;

    const participants = standings.map((p, idx) => ({
      name: p.name,
      color: idx === 0 ? '#84cc16' : '#8b5cf6',
      points: p.coins,
      pointsLabel: `${p.coins} moedas${g.config.partyMode ? ` · ${p.sips} goles` : ''}`,
      members: [p.name],
      memberDetails: [{ name: p.name, nicknameId: p.nicknameId || '' }],
      isWinner: idx === 0
    }));

    Hub.recordGameHistory({
      gameId: 'duelos',
      gameName: 'Duelos & Apostas',
      gameIcon: '⚡',
      winnerLabel: champ.name,
      winnerColor: '#8b5cf6',
      winnerPointsLabel: `${champ.coins} moedas`,
      summary: `${g.config.totalRounds} rondas · ${g.players.length} jogadores`,
      participants
    });
  }

  /* ------------------------------------------------------------------------
     Modal de Regras
     ------------------------------------------------------------------------ */
  function syncRulesModal(activeArea) {
    const locked = activeArea === 'duelos' && isDuelosInProgress();
    dom.modalLockedSummary.classList.toggle('hidden', !locked);
    dom.modalControls.classList.toggle(
      'hidden',
      activeArea !== 'duelos' || dState.view === 'setup' || !dState.game
    );

    if (locked && dState.game) {
      const c = dState.game.config;
      const pills = [
        `👥 ${dState.game.players.length} jogadores`,
        `🪙 ${c.startingCoins} moedas iniciais`,
        `⚔️ ${c.totalRounds} rondas`,
        c.punishmentMode ? '🔥 Castigo: Ativo' : '🔥 Castigo: Off',
        c.partyMode ? '🍻 Festa/Goles: Ativo' : '🍻 Festa/Goles: Off',
        c.cursesMode ? '🧿 Maldições: Ativo' : '🧿 Maldições: Off'
      ];
      dom.modalLockedList.innerHTML = pills
        .map((txt) => `<span class="locked-summary-pill">${Hub.escapeHtml(txt)}</span>`)
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */
  function bindDuelosEvents() {
    // Setup: Retomar / Descartar
    dom.btnResume.addEventListener('click', () => {
      if (!isDuelosInProgress()) return;
      switchDuelosScreen('game');
      renderDuelosGame();
    });
    dom.btnDiscard.addEventListener('click', discardDuelosToSetup);

    // Setup: Jogadores
    dom.btnPlayersMinus.addEventListener('click', () => {
      if (isDuelosInProgress()) return;
      dState.setup.playerCount = Hub.clamp(dState.setup.playerCount - 1, 3, 12);
      syncSetupPlayersArray();
      saveDuelosState();
      renderDuelosSetup();
    });
    dom.btnPlayersPlus.addEventListener('click', () => {
      if (isDuelosInProgress()) return;
      dState.setup.playerCount = Hub.clamp(dState.setup.playerCount + 1, 3, 12);
      syncSetupPlayersArray();
      saveDuelosState();
      renderDuelosSetup();
    });

    // Setup: Moedas & Rondas
    dom.btnCoinsMinus.addEventListener('click', () => {
      if (isDuelosInProgress()) return;
      dState.setup.startingCoins = Hub.clamp(dState.setup.startingCoins - 2, 4, 30);
      saveDuelosState();
      renderDuelosSetup();
    });
    dom.btnCoinsPlus.addEventListener('click', () => {
      if (isDuelosInProgress()) return;
      dState.setup.startingCoins = Hub.clamp(dState.setup.startingCoins + 2, 4, 30);
      saveDuelosState();
      renderDuelosSetup();
    });

    dom.btnRoundsMinus.addEventListener('click', () => {
      if (isDuelosInProgress()) return;
      dState.setup.totalRounds = Hub.clamp(dState.setup.totalRounds - 1, 1, 20);
      saveDuelosState();
      renderDuelosSetup();
    });
    dom.btnRoundsPlus.addEventListener('click', () => {
      if (isDuelosInProgress()) return;
      dState.setup.totalRounds = Hub.clamp(dState.setup.totalRounds + 1, 1, 20);
      saveDuelosState();
      renderDuelosSetup();
    });

    // Setup: Toggles
    dom.togglePunishment.addEventListener('change', (e) => {
      if (isDuelosInProgress()) return;
      dState.setup.punishmentMode = e.target.checked;
      saveDuelosState();
    });
    dom.toggleParty.addEventListener('change', (e) => {
      if (isDuelosInProgress()) return;
      dState.setup.partyMode = e.target.checked;
      saveDuelosState();
    });
    dom.toggleCurses.addEventListener('change', (e) => {
      if (isDuelosInProgress()) return;
      dState.setup.cursesMode = e.target.checked;
      saveDuelosState();
    });
    if (dom.btnCatsAll) {
      dom.btnCatsAll.addEventListener('click', () => {
        if (isDuelosInProgress()) return;
        dState.setup.selectedCategories = ['all'];
        saveDuelosState();
        renderDuelosCategoryPicker(false);
      });
    }

    // Iniciar
    dom.btnStart.addEventListener('click', () => startNewDuelosGame(false));

    // Maldição: penalidade de +1 gole
    dom.btnCursePenalty.addEventListener('click', () => {
      dom.cursePenaltyPanel.classList.toggle('hidden');
    });
    dom.cursePlayers.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-curse-player]');
      if (!btn || !dState.game) return;
      const idx = Number(btn.dataset.cursePlayer);
      const p = dState.game.players[idx];
      if (!p) return;
      p.sips += 1;
      saveDuelosState();
      Hub.playTone(311.13, 0.14, 0, 'triangle', 0.14);
      Hub.showToast(`🧿 ${p.name} quebrou a maldição! (+1 gole)`, 'warn');
      dom.cursePenaltyPanel.classList.add('hidden');
      renderDuelosGame();
    });

    // Fase 0: Veto & Avançar para Apostas
    dom.btnVetoA.addEventListener('click', () => handleVeto('A'));
    dom.btnVetoB.addEventListener('click', () => handleVeto('B'));
    dom.btnStartBetting.addEventListener('click', () => {
      if (!dState.game || !dState.game.round) return;
      dState.game.phase = 'betting';
      dState.game.round.currentBettorPos = 0;
      dState.game.round.bettorRevealed = false;
      currentBetDraft = { targetIndex: null, amount: null };
      saveDuelosState();
      renderDuelosGame();
    });

    // Fase 1: Apostas
    dom.btnBetReveal.addEventListener('click', () => {
      if (!dState.game || !dState.game.round) return;
      dState.game.round.bettorRevealed = true;
      currentBetDraft = { targetIndex: null, amount: null };
      saveDuelosState();
      renderDuelosGame();
    });

    dom.betTargets.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bet-target]');
      if (!btn || btn.disabled) return;
      currentBetDraft.targetIndex = Number(btn.dataset.betTarget);
      renderBettingPhase(dState.game);
    });

    dom.betAmounts.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bet-amount]');
      if (!btn || btn.disabled) return;
      currentBetDraft.amount = Number(btn.dataset.betAmount);
      renderBettingPhase(dState.game);
    });

    dom.btnConfirmBet.addEventListener('click', confirmCurrentBet);

    // Fase 2: Árbitro
    dom.btnOpenTool.addEventListener('click', () => {
      if (!dState.game || !dState.game.round) return;
      dState.game.round.toolOpened = true;
      saveDuelosState();
      renderRefereePhase(dState.game);
    });

    dom.winTypePills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-win-type]');
      if (!btn || !dState.game || !dState.game.round) return;
      selectedWinType = btn.dataset.winType;
      dState.game.round.winType = selectedWinType;
      saveDuelosState();
      dom.winTypePills.querySelectorAll('[data-win-type]').forEach((b) => {
        b.classList.toggle('active', b.dataset.winType === selectedWinType);
      });
    });

    dom.btnWinA.addEventListener('click', () => resolveDuel('A'));
    dom.btnWinB.addEventListener('click', () => resolveDuel('B'));

    // Fase 3: Próximo Duelo / Pódio
    dom.btnNextRound.addEventListener('click', () => {
      const g = dState.game;
      if (!g) return;
      if (g.currentRound >= g.config.totalRounds) {
        finishGameToPodium();
      } else {
        prepareNextRound();
        renderDuelosGame();
      }
    });

    // Fase 4: Pódio Final
    dom.btnPlayAgain.addEventListener('click', () => startNewDuelosGame(true));
    dom.btnNewConfig.addEventListener('click', discardDuelosToSetup);
    dom.btnPodiumHub.addEventListener('click', () => Hub.openHubScreen());

    // Modal Regras
    dom.btnModalSetup.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      clearToolTimers();
      switchDuelosScreen('setup');
      renderDuelosSetup();
    });
    dom.btnModalNewGame.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      discardDuelosToSetup();
    });
  }

  /* ------------------------------------------------------------------------
     Inicialização & Registo no Hub
     ------------------------------------------------------------------------ */
  async function initDuelos() {
    loadDuelosState();
    bindDuelosEvents();

    Hub.registerDuelosController({
      open() {
        if (dState.game && (dState.game.active || dState.game.phase === 'podium') && dState.view === 'game') {
          switchDuelosScreen('game');
          renderDuelosGame();
        } else {
          switchDuelosScreen('setup');
          renderDuelosSetup();
        }
      },
      isGameInProgress: isDuelosInProgress,
      isActivelyPlaying() {
        return isDuelosInProgress() && dState.view === 'game' && dState.game.phase !== 'podium';
      },
      syncRulesModal
    });

    try {
      await loadDuelosData();
    } catch (err) {
      console.error('Erro ao pré-carregar /data/duelos/:', err);
    }
  }

  initDuelos();
})();
