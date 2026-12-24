/* ==========================================================================
   Cadeia de 5 Segundos (Passa a Batata) — Jogo de Mesa para Grupos Grandes
   ========================================================================== */

(() => {
  'use strict';

  const CADEIA_STORAGE_KEY = 'party_hub_cadeia5s_v1';
  const Hub = window.PartyHub;
  if (!Hub) return;

  const CATEGORY_FILES = {
    comida: './data/cadeia-5s/comida.json',
    quotidiano: './data/cadeia-5s/quotidiano.json',
    portugal: './data/cadeia-5s/portugal.json',
    cultura: './data/cadeia-5s/cultura.json',
    natureza: './data/cadeia-5s/natureza.json',
    familia: './data/cadeia-5s/familia.json',
    amigos_20: './data/cadeia-5s/amigos_20.json'
  };
  const MODIFIERS_FILE = './data/cadeia-5s/modificadores.json';

  const RING_RADIUS = 86;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const MODIFIER_TRANSITION_MS = 2000;

  let allCategories = [];
  let allModifiers = [];
  let availableThemes = [];
  let decksLoaded = false;
  let cState = createDefaultState();

  // Web Audio API (independente para respeitar o toggle dedicado do jogo)
  let audioCtx = null;

  // Estado volátil do temporizador em alta precisão
  const turnTimer = {
    durationMs: 5000,
    remainingMs: 5000,
    running: false,
    endAt: 0,
    intervalId: null,
    lastWholeSecTick: null,
    expired: false,
    failedPause: false
  };

  // Estado volátil da pausa de 2s na troca de modificador
  const modTransition = {
    active: false,
    endAt: 0,
    intervalId: null,
    pendingModifier: null
  };

  const $ = (id) => document.getElementById(id);

  const dom = {
    screenSetup: $('screen-cadeia5s-setup'),
    screenGame: $('screen-cadeia5s-game'),

    // Setup
    resumeBanner: $('cadeia5s-resume-banner'),
    resumeSubtitle: $('cadeia5s-resume-subtitle'),
    btnResume: $('btn-cadeia5s-resume'),
    btnDiscard: $('btn-cadeia5s-discard'),

    setupRulesCard: $('cadeia5s-setup-rules-card'),
    lockBanner: $('cadeia5s-lock-banner'),
    themesSummary: $('cadeia5s-themes-summary'),
    btnThemesAll: $('btn-cadeia5s-themes-all'),
    themeChips: $('cadeia5s-theme-chips'),
    timerOptions: $('cadeia5s-timer-options'),
    modFreqOptions: $('cadeia5s-mod-freq-options'),
    scoreModeOptions: $('cadeia5s-score-mode-options'),

    playersModeOptions: $('cadeia5s-players-mode-options'),
    playersPanel: $('cadeia5s-players-panel'),
    formAddPlayer: $('form-c5-add-player'),
    inputPlayerName: $('input-c5-player-name'),
    btnAddPlayer: $('btn-c5-add-player'),
    hubNamesWrap: $('c5-hub-names-wrap'),
    hubNamesChips: $('c5-hub-names-chips'),
    playersList: $('c5-players-list'),

    setupTallyBar: $('c5-setup-tally-bar'),
    setupTallyText: $('c5-setup-tally-text'),
    btnSetupClearScores: $('btn-c5-setup-clear-scores'),

    toggleSound: $('toggle-cadeia5s-sound'),
    toggleVibration: $('toggle-cadeia5s-vibration'),
    validationError: $('cadeia5s-validation-error'),
    btnStart: $('btn-cadeia5s-start'),

    // Game: Play Phase
    phasePlay: $('cadeia5s-phase-play'),
    statPasses: $('c5-stat-passes'),
    statFails: $('c5-stat-fails'),
    statStreak: $('c5-stat-streak'),
    statPointsWrap: $('c5-stat-points-wrap'),
    statPoints: $('c5-stat-points'),

    stageCard: $('c5-stage-card'),
    timerRingWrap: $('c5-timer-ring-wrap'),
    ringProgress: $('c5-ring-progress'),
    timerNumber: $('c5-timer-number'),
    timerCaption: $('c5-timer-caption'),

    themePill: $('c5-theme-pill'),
    modCountdown: $('c5-mod-countdown'),
    categoryText: $('c5-category-text'),

    modifierBox: $('c5-modifier-box'),
    modifierText: $('c5-modifier-text'),
    modifierHint: $('c5-modifier-hint'),

    // Cartão de transição de 2s na troca de modificador
    modTransitionCard: $('c5-mod-transition-card'),
    transitionModText: $('c5-transition-mod-text'),
    transitionModHint: $('c5-transition-mod-hint'),
    transitionBarFill: $('c5-transition-bar-fill'),
    transitionCountdown: $('c5-transition-countdown'),
    btnTransitionConfirm: $('btn-c5-transition-confirm'),

    // Painel de falhas por jogador durante o jogo
    playerFailsPanel: $('c5-player-fails-panel'),
    playerFailsGrid: $('c5-player-fails-grid'),

    btnPass: $('btn-c5-pass'),
    btnFail: $('btn-c5-fail'),
    btnNewCat: $('btn-c5-new-cat'),
    btnPause: $('btn-c5-pause'),
    btnEndRound: $('btn-c5-end-round'),

    // Game: Summary Phase
    phaseSummary: $('cadeia5s-phase-summary'),
    summaryTitle: $('c5-summary-title'),
    summarySubtitle: $('c5-summary-subtitle'),
    summaryGrid: $('c5-summary-grid'),
    summaryPlayersWrap: $('c5-summary-players-wrap'),
    summaryPlayersList: $('c5-summary-players-list'),
    summaryMeta: $('c5-summary-meta'),
    btnSummaryNewRound: $('btn-c5-summary-new-round'),
    btnSummaryChangeThemes: $('btn-c5-summary-change-themes'),
    btnSummaryClearScores: $('btn-c5-summary-clear-scores'),
    btnSummaryHub: $('btn-c5-summary-hub'),

    // Rules Modal
    modalRules: $('modal-rules'),
    modalLockedSummary: $('modal-cadeia5s-locked-summary'),
    modalLockedList: $('modal-cadeia5s-locked-list'),
    modalControls: $('modal-cadeia5s-controls'),
    btnModalSetup: $('btn-modal-cadeia5s-setup'),
    btnModalNewGame: $('btn-modal-cadeia5s-new-game')
  };

  /* ------------------------------------------------------------------------
     Estado Padrão & Persistência (localStorage)
     ------------------------------------------------------------------------ */
  function createDefaultState() {
    return {
      setup: {
        selectedThemes: ['all'],
        turnSeconds: 5,
        modifierFreq: 3, // 0 = desligado
        scoreMode: 'chaos', // 'chaos' | 'fails_by_player' | 'points'
        playersMode: 'free', // 'free' | 'named'
        players: [],
        sound: true,
        vibration: true
      },
      sessionTally: {
        totalPoints: 0,
        totalFails: 0,
        playerFails: {}
      },
      categoryQueues: {},
      modifierQueue: [],
      lastCategoryKey: null,
      lastModifierId: null,
      game: null,
      view: 'setup' // 'setup' | 'game'
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CADEIA_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const def = createDefaultState();
      cState = {
        ...def,
        ...parsed,
        setup: { ...def.setup, ...(parsed.setup || {}) },
        sessionTally: {
          ...def.sessionTally,
          ...(parsed.sessionTally || {}),
          playerFails: { ...((parsed.sessionTally && parsed.sessionTally.playerFails) || {}) }
        },
        categoryQueues: { ...(parsed.categoryQueues || {}) },
        modifierQueue: Array.isArray(parsed.modifierQueue) ? [...parsed.modifierQueue] : []
      };
      if (!Array.isArray(cState.setup.selectedThemes) || cState.setup.selectedThemes.length === 0) {
        cState.setup.selectedThemes = ['all'];
      }
      if (![5, 7, 10].includes(Number(cState.setup.turnSeconds))) {
        cState.setup.turnSeconds = 5;
      }
      if (![0, 2, 3, 5].includes(Number(cState.setup.modifierFreq))) {
        cState.setup.modifierFreq = 3;
      }
      if (!['chaos', 'fails_by_player', 'points'].includes(cState.setup.scoreMode)) {
        cState.setup.scoreMode = 'chaos';
      }
      if (cState.setup.playersMode !== 'free' && cState.setup.playersMode !== 'named') {
        cState.setup.playersMode = 'free';
      }
      if (!Array.isArray(cState.setup.players)) {
        cState.setup.players = [];
      } else {
        cState.setup.players = cState.setup.players
          .map((n) => String(n || '').trim().slice(0, 22))
          .filter(Boolean);
      }
    } catch (err) {
      console.warn('Não foi possível restaurar o estado de Cadeia de 5 Segundos:', err);
      cState = createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(CADEIA_STORAGE_KEY, JSON.stringify(cState));
    } catch (err) {
      console.warn('Falha ao guardar Cadeia de 5 Segundos:', err);
    }
    Hub.refreshHubBadges();
  }

  function isGameInProgress() {
    return Boolean(cState.game && cState.game.active && cState.game.phase === 'play');
  }

  /* ------------------------------------------------------------------------
     Reaproveitar Nomes Guardados no localStorage do Hub
     ------------------------------------------------------------------------ */
  function collectHubSavedNames() {
    const namesMap = new Map(); // lower -> display

    const addName = (raw) => {
      const clean = String(raw || '').trim().slice(0, 22);
      if (!clean) return;
      // Ignorar placeholders genéricos
      if (/^(jogador|equipa)\s+\d+$/i.test(clean)) return;
      const key = clean.toLowerCase();
      if (!namesMap.has(key)) namesMap.set(key, clean);
    };

    const readJson = (key) => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    };

    // 1. Nicknames do Hub
    const nicks = readJson('party_hub_nicknames_v1');
    if (Array.isArray(nicks)) {
      nicks.forEach((n) => addName(n && n.name));
    }

    // 2. Party Game
    const party = readJson('party_equipas_state_v1');
    if (party && party.setup && Array.isArray(party.setup.players)) {
      party.setup.players.forEach((p) => addName(p && p.name));
    }

    // 3. Na Escala
    const escala = readJson('party_hub_escala_v1');
    if (escala && escala.setup) {
      if (Array.isArray(escala.setup.soloPlayers)) {
        escala.setup.soloPlayers.forEach((p) => addName(p && p.name));
      }
      if (Array.isArray(escala.setup.teamPlayers)) {
        escala.setup.teamPlayers.forEach((p) => addName(p && p.name));
      }
    }

    // 4. Impostor
    const impostor = readJson('party_hub_impostor_v1');
    if (impostor && impostor.setup && Array.isArray(impostor.setup.players)) {
      impostor.setup.players.forEach((p) => addName(p && p.name));
    }

    // 5. Duelos & Apostas
    const duelos = readJson('party_hub_duelos_v1');
    if (duelos && duelos.setup && Array.isArray(duelos.setup.players)) {
      duelos.setup.players.forEach((p) => addName(p && p.name));
    }

    return Array.from(namesMap.values());
  }

  function addPlayerName(rawName) {
    const clean = String(rawName || '').trim().slice(0, 22);
    if (!clean) return false;
    const exists = cState.setup.players.some((p) => p.toLowerCase() === clean.toLowerCase());
    if (exists) {
      Hub.showToast(`«${clean}» já está na lista.`, 'info');
      return false;
    }
    if (cState.setup.players.length >= 20) {
      Hub.showToast('Limite máximo de 20 jogadores na lista.', 'warn');
      return false;
    }
    cState.setup.players.push(clean);
    cState.setup.playersMode = 'named';
    hideValidationError();
    saveState();
    renderSetupScreen();
    return true;
  }

  function removePlayerName(name) {
    cState.setup.players = cState.setup.players.filter((p) => p !== name);
    saveState();
    renderSetupScreen();
  }

  function clearScoresAndFails() {
    cState.sessionTally = {
      totalPoints: 0,
      totalFails: 0,
      playerFails: {}
    };
    if (cState.game) {
      cState.game.points = 0;
      cState.game.fails = 0;
      if (cState.game.playerFails && typeof cState.game.playerFails === 'object') {
        Object.keys(cState.game.playerFails).forEach((k) => {
          cState.game.playerFails[k] = 0;
        });
      }
    }
    saveState();
    renderSetupScreen();
    if (cState.view === 'game' && cState.game) {
      renderGameScreen();
    }
    Hub.showToast('🧹 Pontos e falhas limpos!', 'info');
  }

  function showValidationError(msg) {
    if (!dom.validationError) return;
    dom.validationError.textContent = msg;
    dom.validationError.classList.remove('hidden');
  }

  function hideValidationError() {
    if (!dom.validationError) return;
    dom.validationError.classList.add('hidden');
    dom.validationError.textContent = '';
  }

  /* ------------------------------------------------------------------------
     Áudio (Web Audio API simples) & Vibração (com fallback silencioso)
     ------------------------------------------------------------------------ */
  function ensureAudioContext() {
    if (!cState.setup.sound) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, durationSec, startOffset = 0, type = 'sine', gainVal = 0.14) {
    if (!cState.setup.sound) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Silencioso em browsers sem suporte
    }
  }

  function sfxPass() {
    playTone(587.33, 0.08, 0, 'triangle', 0.13);
    playTone(880, 0.1, 0.055, 'triangle', 0.14);
  }

  function sfxModifier() {
    playTone(523.25, 0.09, 0, 'sine', 0.14);
    playTone(659.25, 0.09, 0.08, 'sine', 0.14);
    playTone(1046.5, 0.16, 0.16, 'triangle', 0.16);
  }

  function sfxTickUrgent(sec) {
    playTone(sec <= 1 ? 920 : 740, 0.07, 0, 'square', 0.09);
  }

  function sfxFailOrTimeout() {
    playTone(230, 0.18, 0, 'sawtooth', 0.14);
    playTone(165, 0.28, 0.16, 'sawtooth', 0.16);
  }

  function sfxRoundEnd() {
    playTone(523.25, 0.11, 0, 'triangle', 0.13);
    playTone(659.25, 0.11, 0.1, 'triangle', 0.13);
    playTone(783.99, 0.22, 0.2, 'triangle', 0.15);
  }

  function triggerVibrate(pattern) {
    if (!cState.setup.vibration) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Fallback silencioso
    }
  }

  /* ------------------------------------------------------------------------
     Carregamento dos Ficheiros JSON em /data/cadeia-5s/
     ------------------------------------------------------------------------ */
  async function loadDecks() {
    const categoryEntries = await Promise.all(
      Object.entries(CATEGORY_FILES).map(async ([themeKey, path]) => {
        const res = await fetch(path, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status} em ${path}`);
        const raw = await res.json();
        if (!Array.isArray(raw) || raw.length === 0) {
          throw new Error(`Ficheiro de categorias vazio: ${path}`);
        }
        return raw
          .filter((item) => item && typeof item.categoria === 'string' && item.categoria.trim())
          .map((item, idx) => ({
            id: item.id != null ? item.id : idx + 1,
            tema: themeKey,
            categoria: item.categoria.trim(),
            _key: `${themeKey}:${item.id != null ? item.id : idx}`
          }));
      })
    );

    const modRes = await fetch(MODIFIERS_FILE, { cache: 'no-cache' });
    if (!modRes.ok) throw new Error(`HTTP ${modRes.status} em ${MODIFIERS_FILE}`);
    const rawMods = await modRes.json();
    if (!Array.isArray(rawMods) || rawMods.length === 0) {
      throw new Error(`Ficheiro de modificadores vazio: ${MODIFIERS_FILE}`);
    }

    allCategories = categoryEntries.flat();
    availableThemes = Object.keys(CATEGORY_FILES);
    allModifiers = rawMods
      .filter((m) => m && typeof m.texto === 'string' && m.texto.trim())
      .map((m, idx) => ({
        id: m.id != null ? m.id : idx + 1,
        texto: m.texto.trim(),
        dica: typeof m.dica === 'string' ? m.dica.trim() : ''
      }));

    decksLoaded = true;
    renderSetupScreen();
  }

  function getCategoryPool(selectedThemes) {
    if (Array.isArray(selectedThemes) && selectedThemes.length > 0 && !selectedThemes.includes('all')) {
      const allowed = new Set(selectedThemes);
      const filtered = allCategories.filter((c) => allowed.has(c.tema));
      if (filtered.length > 0) return filtered;
    }
    return allCategories;
  }

  function drawCategory(selectedThemes) {
    const pool = getCategoryPool(selectedThemes);
    if (!pool.length) {
      return { id: 0, tema: 'comida', categoria: 'Pratos típicos portugueses', _key: 'fallback' };
    }

    const queueKey =
      !selectedThemes || selectedThemes.includes('all')
        ? 'all'
        : `themes:${[...selectedThemes].sort().join(',')}`;

    let queue = cState.categoryQueues[queueKey];
    if (!Array.isArray(queue) || queue.length === 0) {
      queue = Hub.shuffleArray(pool.map((c) => c._key));
      if (queue.length > 1 && queue[0] === cState.lastCategoryKey) {
        [queue[0], queue[queue.length - 1]] = [queue[queue.length - 1], queue[0]];
      }
      cState.categoryQueues[queueKey] = queue;
    }

    const nextKey = queue.shift();
    cState.categoryQueues[queueKey] = queue;
    cState.lastCategoryKey = nextKey;

    return pool.find((c) => c._key === nextKey) || pool[0];
  }

  function drawModifier() {
    if (!allModifiers.length) return null;
    if (!Array.isArray(cState.modifierQueue) || cState.modifierQueue.length === 0) {
      const fresh = Hub.shuffleArray(allModifiers.map((m) => m.id));
      if (fresh.length > 1 && fresh[0] === cState.lastModifierId) {
        [fresh[0], fresh[fresh.length - 1]] = [fresh[fresh.length - 1], fresh[0]];
      }
      cState.modifierQueue = fresh;
    }
    const nextId = cState.modifierQueue.shift();
    cState.lastModifierId = nextId;
    return allModifiers.find((m) => m.id === nextId) || allModifiers[0];
  }

  /* ------------------------------------------------------------------------
     Pausa de 2s na Troca de Modificador
     ------------------------------------------------------------------------ */
  function clearModTransitionInterval() {
    if (modTransition.intervalId) {
      clearInterval(modTransition.intervalId);
      modTransition.intervalId = null;
    }
  }

  function startModifierTransition(nextModifier) {
    if (!cState.game || !cState.game.active || !nextModifier) return;
    clearTimerInterval();
    clearModTransitionInterval();

    // Congela o relógio no máximo para a passagem seguinte
    const durationMs = (cState.game.rules.turnSeconds || 5) * 1000;
    turnTimer.durationMs = durationMs;
    turnTimer.remainingMs = durationMs;
    turnTimer.running = false;
    turnTimer.expired = false;
    turnTimer.failedPause = false;

    modTransition.active = true;
    modTransition.pendingModifier = nextModifier;
    modTransition.endAt = performance.now() + MODIFIER_TRANSITION_MS;

    cState.game.pendingModifier = nextModifier;
    cState.game.paused = true;
    cState.game.remainingMs = durationMs;
    saveState();

    renderGameScreen();
    updateTransitionVisual();
    sfxModifier();
    triggerVibrate([40, 35, 65]);

    modTransition.intervalId = setInterval(() => {
      const left = Math.max(0, modTransition.endAt - performance.now());
      updateTransitionVisual(left);
      if (left <= 0) {
        completeModifierTransition(true);
      }
    }, 40);
  }

  function updateTransitionVisual(leftMsOverride) {
    if (!modTransition.active || !dom.modTransitionCard) return;
    const leftMs =
      typeof leftMsOverride === 'number'
        ? leftMsOverride
        : Math.max(0, modTransition.endAt - performance.now());
    const ratio = Math.max(0, Math.min(1, leftMs / MODIFIER_TRANSITION_MS));

    if (dom.transitionCountdown) {
      dom.transitionCountdown.textContent = `A retomar em ${(leftMs / 1000).toFixed(1)}s...`;
    }
    if (dom.transitionBarFill) {
      dom.transitionBarFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    }
  }

  function completeModifierTransition(autoStartTimer = true) {
    if (!modTransition.active) return;
    clearModTransitionInterval();

    const appliedMod = modTransition.pendingModifier || (cState.game && cState.game.pendingModifier);
    modTransition.active = false;
    modTransition.pendingModifier = null;

    if (cState.game && cState.game.active) {
      if (appliedMod) {
        cState.game.currentModifier = appliedMod;
      }
      cState.game.pendingModifier = null;
      saveState();
      renderGameScreen(true);
      if (autoStartTimer) {
        startTurnTimer(true);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Cronómetro Circular SVG
     ------------------------------------------------------------------------ */
  function clearTimerInterval() {
    if (turnTimer.intervalId) {
      clearInterval(turnTimer.intervalId);
      turnTimer.intervalId = null;
    }
  }

  function updateRingVisual() {
    if (!dom.ringProgress || !dom.timerNumber || !dom.timerRingWrap) return;

    const durationMs = Math.max(1000, turnTimer.durationMs);
    const remMs = Math.max(0, Math.min(durationMs, turnTimer.remainingMs));
    const ratio = remMs / durationMs;
    const offset = RING_CIRCUMFERENCE * (1 - ratio);

    dom.ringProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE.toFixed(2)}`;
    dom.ringProgress.style.strokeDashoffset = `${offset.toFixed(2)}`;

    const secondsVal = remMs / 1000;
    dom.timerNumber.textContent = secondsVal >= 10 ? secondsVal.toFixed(0) : secondsVal.toFixed(1);

    let visualState = 'state-normal';
    let caption = 'PASSA O OBJETO!';

    if (modTransition.active) {
      visualState = 'state-paused';
      caption = 'NOVO MODIFICADOR';
    } else if (turnTimer.expired) {
      visualState = 'state-expired';
      caption = 'TEMPO ESGOTADO!';
    } else if (turnTimer.failedPause) {
      visualState = 'state-failed';
      caption = 'FALHOU — CONTINUA!';
    } else if (!turnTimer.running) {
      visualState = 'state-paused';
      caption = 'EM PAUSA';
    } else if (remMs <= 2000) {
      visualState = 'state-danger';
      caption = 'RÁPIDO!';
    } else if (ratio <= 0.45) {
      visualState = 'state-warn';
      caption = 'A ACABAR...';
    }

    dom.timerRingWrap.classList.remove(
      'state-normal',
      'state-warn',
      'state-danger',
      'state-expired',
      'state-paused',
      'state-failed'
    );
    dom.timerRingWrap.classList.add(visualState);
    if (dom.timerCaption) {
      dom.timerCaption.textContent = caption;
    }

    if (dom.btnPause) {
      if (modTransition.active) {
        dom.btnPause.textContent = '▶ Retomar Já';
      } else if (turnTimer.running) {
        dom.btnPause.textContent = '⏸ Pausar';
      } else if (turnTimer.expired || turnTimer.failedPause) {
        dom.btnPause.textContent = '▶ Reiniciar Tempo';
      } else {
        dom.btnPause.textContent = '▶ Retomar';
      }
    }
  }

  function startTurnTimer(resetFull = true) {
    if (!cState.game || !cState.game.active) return;
    if (modTransition.active) {
      completeModifierTransition(false);
    }
    clearTimerInterval();

    const durationMs = (cState.game.rules.turnSeconds || 5) * 1000;
    turnTimer.durationMs = durationMs;
    if (resetFull || turnTimer.remainingMs <= 0) {
      turnTimer.remainingMs = durationMs;
    }
    turnTimer.expired = false;
    turnTimer.failedPause = false;
    turnTimer.running = true;
    turnTimer.lastWholeSecTick = null;
    turnTimer.endAt = performance.now() + turnTimer.remainingMs;

    cState.game.paused = false;
    cState.game.remainingMs = turnTimer.remainingMs;
    updateRingVisual();

    turnTimer.intervalId = setInterval(() => {
      const now = performance.now();
      const left = Math.max(0, turnTimer.endAt - now);
      turnTimer.remainingMs = left;

      // Bipe nos últimos 2 segundos (2s e 1s)
      const ceilSec = Math.ceil(left / 1000);
      if (left > 0 && ceilSec <= 2 && ceilSec !== turnTimer.lastWholeSecTick) {
        turnTimer.lastWholeSecTick = ceilSec;
        sfxTickUrgent(ceilSec);
      }

      if (left <= 0) {
        clearTimerInterval();
        turnTimer.running = false;
        turnTimer.expired = true;
        turnTimer.remainingMs = 0;
        if (cState.game) {
          cState.game.remainingMs = 0;
          cState.game.paused = true;
          saveState();
        }
        sfxFailOrTimeout();
        triggerVibrate([140, 60, 180]);
      }

      updateRingVisual();
    }, 50);
  }

  function pauseTurnTimer(silent = false) {
    if (modTransition.active) {
      completeModifierTransition(false);
    }
    if (turnTimer.running) {
      turnTimer.remainingMs = Math.max(0, turnTimer.endAt - performance.now());
    }
    clearTimerInterval();
    turnTimer.running = false;
    if (cState.game && cState.game.active) {
      cState.game.paused = true;
      cState.game.remainingMs = Math.round(turnTimer.remainingMs);
      if (!silent) saveState();
    }
    updateRingVisual();
  }

  /* ------------------------------------------------------------------------
     Renderização: Ecrã de Configuração
     ------------------------------------------------------------------------ */
  function formatThemesLabel(selectedThemes) {
    if (!Array.isArray(selectedThemes) || selectedThemes.length === 0 || selectedThemes.includes('all')) {
      return 'Todos os temas';
    }
    return selectedThemes.map((t) => Hub.formatThemeMeta(t).label).join(', ');
  }

  function formatScoreModeLabel(mode) {
    if (mode === 'points') return '🏆 Pontos por ronda';
    if (mode === 'fails_by_player') return '💥 Falhas por jogador';
    return '🔥 Sem pontos / Só caos';
  }

  function renderThemePicker(locked) {
    if (!dom.btnThemesAll || !dom.themeChips) return;

    const sel = cState.setup.selectedThemes || ['all'];
    const isAll = sel.includes('all') || sel.length === 0;

    dom.btnThemesAll.classList.toggle('active', isAll);
    dom.btnThemesAll.disabled = locked;

    dom.themeChips.innerHTML = '';
    const themesToRender = availableThemes.length ? availableThemes : Object.keys(CATEGORY_FILES);

    themesToRender.forEach((themeKey) => {
      const meta = Hub.formatThemeMeta(themeKey);
      const count = allCategories.filter((c) => c.tema === themeKey).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn theme-chip';
      btn.dataset.themeKey = themeKey;
      btn.disabled = locked;
      const isSelected = !isAll && sel.includes(themeKey);
      btn.classList.toggle('active', isSelected);
      btn.textContent = count > 0 ? `${meta.icon} ${meta.label} (${count})` : `${meta.icon} ${meta.label}`;
      btn.addEventListener('click', () => {
        if (isGameInProgress()) return;
        toggleThemeChip(themeKey);
      });
      dom.themeChips.appendChild(btn);
    });

    if (dom.themesSummary) {
      if (isAll) {
        dom.themesSummary.textContent = `A usar todos os temas (${allCategories.length} categorias disponíveis).`;
      } else {
        const poolCount = getCategoryPool(sel).length;
        dom.themesSummary.textContent = `Selecionados: ${formatThemesLabel(sel)} (${poolCount} categorias).`;
      }
    }
  }

  function toggleThemeChip(themeKey) {
    let sel = Array.isArray(cState.setup.selectedThemes) ? [...cState.setup.selectedThemes] : ['all'];
    if (sel.includes('all')) {
      sel = [themeKey];
    } else if (sel.includes(themeKey)) {
      sel = sel.filter((t) => t !== themeKey);
      if (sel.length === 0) sel = ['all'];
    } else {
      sel.push(themeKey);
      const allKeys = availableThemes.length ? availableThemes : Object.keys(CATEGORY_FILES);
      if (sel.length >= allKeys.length) {
        sel = ['all'];
      }
    }
    cState.setup.selectedThemes = sel;
    saveState();
    renderSetupScreen();
  }

  function renderPlayersSetup(locked) {
    const isNamed = cState.setup.playersMode === 'named';
    if (dom.playersModeOptions) {
      dom.playersModeOptions.querySelectorAll('.segmented-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.c5Pmode === cState.setup.playersMode);
        btn.disabled = locked;
      });
    }

    if (dom.playersPanel) {
      dom.playersPanel.classList.toggle('hidden', !isNamed);
    }

    if (dom.inputPlayerName) dom.inputPlayerName.disabled = locked;
    if (dom.btnAddPlayer) dom.btnAddPlayer.disabled = locked;

    // Nomes reaproveitáveis do Hub
    if (dom.hubNamesWrap && dom.hubNamesChips) {
      const existingLower = new Set(cState.setup.players.map((p) => p.toLowerCase()));
      const suggestions = collectHubSavedNames().filter((n) => !existingLower.has(n.toLowerCase()));
      dom.hubNamesWrap.classList.toggle('hidden', suggestions.length === 0);
      dom.hubNamesChips.innerHTML = '';
      suggestions.forEach((name) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill-btn c5-hub-name-chip';
        btn.disabled = locked;
        btn.textContent = `+ ${name}`;
        btn.addEventListener('click', () => {
          if (isGameInProgress()) return;
          addPlayerName(name);
        });
        dom.hubNamesChips.appendChild(btn);
      });
    }

    // Lista de jogadores adicionados
    if (dom.playersList) {
      dom.playersList.innerHTML = '';
      if (cState.setup.players.length === 0) {
        const hint = document.createElement('p');
        hint.className = 'muted small';
        hint.textContent =
          cState.setup.scoreMode === 'fails_by_player'
            ? 'Adiciona pelo menos 1 jogador acima (ou toca num nome do Hub) para contar falhas por jogador.'
            : 'Nenhum jogador adicionado ainda. Podes adicionar nomes ou voltar a Roda Livre.';
        dom.playersList.appendChild(hint);
      } else {
        cState.setup.players.forEach((name) => {
          const failsCount = (cState.sessionTally && cState.sessionTally.playerFails && cState.sessionTally.playerFails[name]) || 0;
          const chip = document.createElement('span');
          chip.className = 'c5-player-chip';
          chip.innerHTML = `
            <span>${Hub.escapeHtml(name)}${failsCount > 0 ? ` <em>(${failsCount}💥)</em>` : ''}</span>
            <button type="button" class="c5-player-chip-remove" aria-label="Remover ${Hub.escapeHtml(name)}" title="Remover jogador"${locked ? ' disabled' : ''}>✕</button>
          `;
          const removeBtn = chip.querySelector('.c5-player-chip-remove');
          if (removeBtn) {
            removeBtn.addEventListener('click', () => {
              if (isGameInProgress()) return;
              removePlayerName(name);
            });
          }
          dom.playersList.appendChild(chip);
        });
      }
    }
  }

  function renderSetupTallyBar(locked) {
    if (!dom.setupTallyBar || !dom.setupTallyText) return;
    const t = cState.sessionTally || { totalPoints: 0, totalFails: 0, playerFails: {} };
    const totalPlayerFails = Object.values(t.playerFails || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
    const hasAny = (t.totalPoints || 0) > 0 || (t.totalFails || 0) > 0 || totalPlayerFails > 0;

    dom.setupTallyBar.classList.toggle('hidden', !hasAny);
    if (hasAny) {
      const parts = [];
      if (t.totalPoints > 0) parts.push(`${t.totalPoints} pts`);
      if (t.totalFails > 0 || totalPlayerFails > 0) parts.push(`${Math.max(t.totalFails, totalPlayerFails)} falhas`);
      dom.setupTallyText.textContent = `Registo guardado na sessão: ${parts.join(' · ')}`;
    }
    if (dom.btnSetupClearScores) {
      dom.btnSetupClearScores.disabled = locked;
    }
  }

  function renderSetupScreen() {
    const locked = isGameInProgress();

    // Banner de retomar ronda ativa
    if (dom.resumeBanner) {
      dom.resumeBanner.classList.toggle('hidden', !locked);
      if (locked && dom.resumeSubtitle && cState.game) {
        const g = cState.game;
        dom.resumeSubtitle.textContent = `${g.passes} passagens · ${g.fails} falhas · ${g.rules.turnSeconds}s/turno · ${formatThemesLabel(g.rules.selectedThemes)}`;
      }
    }

    if (dom.lockBanner) {
      dom.lockBanner.classList.toggle('hidden', !locked);
    }
    if (dom.setupRulesCard) {
      dom.setupRulesCard.classList.toggle('is-locked', locked);
    }

    renderThemePicker(locked);

    // Tempo por turno
    if (dom.timerOptions) {
      dom.timerOptions.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.c5Seconds) === Number(cState.setup.turnSeconds));
        btn.disabled = locked;
      });
    }

    // Frequência de modificadores
    if (dom.modFreqOptions) {
      dom.modFreqOptions.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.c5Modfreq) === Number(cState.setup.modifierFreq));
        btn.disabled = locked;
      });
    }

    // Modo de pontuação (3 opções)
    if (dom.scoreModeOptions) {
      dom.scoreModeOptions.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.c5Score === cState.setup.scoreMode);
        btn.disabled = locked;
      });
    }

    renderPlayersSetup(locked);
    renderSetupTallyBar(locked);

    // Som e vibração
    if (dom.toggleSound) {
      dom.toggleSound.checked = Boolean(cState.setup.sound);
      dom.toggleSound.disabled = locked;
    }
    if (dom.toggleVibration) {
      dom.toggleVibration.checked = Boolean(cState.setup.vibration);
      dom.toggleVibration.disabled = locked;
    }

    if (dom.btnStart) {
      dom.btnStart.disabled = locked || !decksLoaded;
      dom.btnStart.textContent = locked ? '🔒 Ronda em curso (Retoma acima)' : '🔥 Começar Ronda';
    }
  }

  /* ------------------------------------------------------------------------
     Fluxo de Jogo: Iniciar, Passar, Falhar, Nova Categoria, Resumo
     ------------------------------------------------------------------------ */
  function startNewRound() {
    if (!decksLoaded) {
      Hub.showToast('A carregar categorias, tenta novamente num instante.', 'warn');
      return;
    }
    hideValidationError();

    const scoreMode = ['chaos', 'fails_by_player', 'points'].includes(cState.setup.scoreMode)
      ? cState.setup.scoreMode
      : 'chaos';

    const playersMode = scoreMode === 'fails_by_player' ? 'named' : cState.setup.playersMode;
    const activePlayers = playersMode === 'named' ? [...cState.setup.players] : [];

    if (scoreMode === 'fails_by_player' && activePlayers.length === 0) {
      cState.setup.playersMode = 'named';
      renderSetupScreen();
      showValidationError('No modo «Falhas por jogador», adiciona pelo menos 1 jogador antes de começar.');
      if (dom.inputPlayerName) dom.inputPlayerName.focus();
      return;
    }

    ensureAudioContext();

    const rules = {
      selectedThemes: [...(cState.setup.selectedThemes || ['all'])],
      turnSeconds: Number(cState.setup.turnSeconds) || 5,
      modifierFreq: Number(cState.setup.modifierFreq) || 0,
      scoreMode,
      playersMode,
      players: activePlayers
    };

    const playerFails = {};
    activePlayers.forEach((p) => {
      playerFails[p] = 0;
    });

    const firstCat = drawCategory(rules.selectedThemes);

    cState.game = {
      active: true,
      phase: 'play', // 'play' | 'summary'
      rules,
      passes: 0,
      fails: 0,
      streak: 0,
      bestStreak: 0,
      points: 0,
      playerFails,
      categoriesPlayed: 1,
      modifiersActivated: 0,
      passesSinceModifier: 0,
      currentCategory: firstCat,
      currentModifier: null,
      pendingModifier: null,
      paused: false,
      remainingMs: rules.turnSeconds * 1000,
      startedAt: new Date().toISOString()
    };

    cState.view = 'game';
    saveState();
    showGameScreen();
    renderGameScreen();
    startTurnTimer(true);
    triggerVibrate(35);
  }

  function handlePass() {
    if (!cState.game || !cState.game.active) return;
    ensureAudioContext();

    // Se o jogador carregar em Passar durante a pausa de 2s, confirma e retoma logo
    if (modTransition.active) {
      completeModifierTransition(true);
      return;
    }

    const g = cState.game;
    g.passes += 1;
    g.streak += 1;
    if (g.streak > g.bestStreak) g.bestStreak = g.streak;
    if (g.rules.scoreMode === 'points') {
      g.points += 1;
      cState.sessionTally.totalPoints = (cState.sessionTally.totalPoints || 0) + 1;
    }

    if (g.rules.modifierFreq > 0) {
      g.passesSinceModifier += 1;
      if (g.passesSinceModifier >= g.rules.modifierFreq) {
        g.passesSinceModifier = 0;
        const nextMod = drawModifier();
        g.modifiersActivated += 1;
        if (nextMod) {
          startModifierTransition(nextMod);
          return;
        }
      }
    }

    saveState();
    renderGameScreen(false);
    startTurnTimer(true);
    sfxPass();
    triggerVibrate(22);
  }

  function recordFailCore(playerName = null) {
    if (!cState.game || !cState.game.active) return;
    ensureAudioContext();

    if (modTransition.active) {
      completeModifierTransition(false);
    }

    const g = cState.game;
    g.fails += 1;
    g.streak = 0;
    cState.sessionTally.totalFails = (cState.sessionTally.totalFails || 0) + 1;

    if (playerName) {
      if (!g.playerFails) g.playerFails = {};
      g.playerFails[playerName] = (g.playerFails[playerName] || 0) + 1;
      if (!cState.sessionTally.playerFails) cState.sessionTally.playerFails = {};
      cState.sessionTally.playerFails[playerName] = (cState.sessionTally.playerFails[playerName] || 0) + 1;
    }

    clearTimerInterval();
    turnTimer.running = false;
    turnTimer.expired = false;
    turnTimer.failedPause = true;
    turnTimer.remainingMs = g.rules.turnSeconds * 1000;
    g.paused = true;
    g.remainingMs = turnTimer.remainingMs;

    saveState();
    renderGameScreen();
    sfxFailOrTimeout();
    triggerVibrate([100, 50, 120]);

    if (playerName) {
      Hub.showToast(`💥 +1 falha para ${playerName} — continuam todos em jogo!`, 'warn');
    } else if (g.rules.scoreMode === 'fails_by_player' && g.rules.players && g.rules.players.length > 0) {
      Hub.showToast('Falha registada! Toca num nome abaixo para somar +1 falha individual.', 'warn');
    } else {
      Hub.showToast('Sem eliminações! Passa o objeto e carrega em Passar ou Nova Categoria.', 'warn');
    }
  }

  function handleFail() {
    recordFailCore(null);
  }

  function handlePlayerFailTap(playerName) {
    recordFailCore(playerName);
  }

  function handleNewCategory() {
    if (!cState.game || !cState.game.active) return;
    ensureAudioContext();

    if (modTransition.active) {
      completeModifierTransition(false);
    }

    const g = cState.game;
    g.currentCategory = drawCategory(g.rules.selectedThemes);
    g.categoriesPlayed += 1;

    saveState();
    renderGameScreen();
    startTurnTimer(true);
    sfxPass();
    triggerVibrate(25);
  }

  function handlePauseToggle() {
    if (!cState.game || !cState.game.active) return;
    ensureAudioContext();

    if (modTransition.active) {
      completeModifierTransition(true);
      return;
    }

    if (turnTimer.running) {
      pauseTurnTimer(false);
    } else if (turnTimer.expired || turnTimer.failedPause) {
      startTurnTimer(true);
    } else {
      startTurnTimer(false);
    }
  }

  function handleEndRound() {
    if (!cState.game) return;
    pauseTurnTimer(true);

    const g = cState.game;
    g.active = false;
    g.phase = 'summary';
    g.endedAt = new Date().toISOString();

    saveState();
    sfxRoundEnd();
    triggerVibrate([40, 30, 50]);
    renderGameScreen();
  }

  function discardActiveRound() {
    pauseTurnTimer(true);
    cState.game = null;
    cState.view = 'setup';
    saveState();
    showSetupScreen();
    renderSetupScreen();
  }

  /* ------------------------------------------------------------------------
     Renderização: Ecrã de Jogo & Resumo Final
     ------------------------------------------------------------------------ */
  function renderPlayerFailsPanel(g) {
    if (!dom.playerFailsPanel || !dom.playerFailsGrid) return;
    const players = Array.isArray(g.rules.players) ? g.rules.players : [];
    const showPanel = g.rules.scoreMode === 'fails_by_player' && players.length > 0;

    dom.playerFailsPanel.classList.toggle('hidden', !showPanel);
    if (!showPanel) return;

    dom.playerFailsGrid.innerHTML = '';
    players.forEach((name) => {
      const roundCount = (g.playerFails && g.playerFails[name]) || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `c5-player-fail-btn ${roundCount > 0 ? 'has-fails' : ''}`;
      btn.innerHTML = `
        <span class="c5-pf-name">${Hub.escapeHtml(name)}</span>
        <span class="c5-pf-badge">+1 · <strong>${roundCount}</strong></span>
      `;
      btn.addEventListener('click', () => handlePlayerFailTap(name));
      dom.playerFailsGrid.appendChild(btn);
    });
  }

  function renderGameScreen(flashModifier = false) {
    const g = cState.game;
    if (!g) {
      showSetupScreen();
      renderSetupScreen();
      return;
    }

    const isSummary = g.phase === 'summary';
    if (dom.phasePlay) dom.phasePlay.classList.toggle('hidden', isSummary);
    if (dom.phaseSummary) dom.phaseSummary.classList.toggle('hidden', !isSummary);

    if (isSummary) {
      renderSummaryPhase(g);
      return;
    }

    // Estatísticas no topo
    if (dom.statPasses) dom.statPasses.textContent = String(g.passes);
    if (dom.statFails) dom.statFails.textContent = String(g.fails);
    if (dom.statStreak) dom.statStreak.textContent = String(g.streak);
    if (dom.statPointsWrap && dom.statPoints) {
      const showPoints = g.rules.scoreMode === 'points';
      dom.statPointsWrap.classList.toggle('hidden', !showPoints);
      dom.statPoints.textContent = String(g.points);
    }

    // Categoria atual
    const cat = g.currentCategory || { tema: 'comida', categoria: 'Pratos típicos portugueses' };
    const meta = Hub.formatThemeMeta(cat.tema);
    if (dom.themePill) {
      dom.themePill.textContent = `${meta.icon} ${meta.label}`;
    }
    if (dom.categoryText) {
      dom.categoryText.textContent = cat.categoria;
    }

    // Contador até próximo modificador
    if (dom.modCountdown) {
      if (g.rules.modifierFreq > 0) {
        const remaining = g.rules.modifierFreq - g.passesSinceModifier;
        dom.modCountdown.textContent =
          modTransition.active
            ? 'Novo modificador a entrar!'
            : remaining === 1
              ? 'Próximo modificador na próxima passagem!'
              : `Próximo modificador em ${remaining} passagens`;
      } else {
        dom.modCountdown.textContent = 'Modificadores desligados';
      }
    }

    // Cartão de transição de 2s vs. Badge do Modificador Ativo
    if (dom.modTransitionCard) {
      dom.modTransitionCard.classList.toggle('hidden', !modTransition.active);
      if (modTransition.active && modTransition.pendingModifier) {
        if (dom.transitionModText) dom.transitionModText.textContent = modTransition.pendingModifier.texto;
        if (dom.transitionModHint) {
          dom.transitionModHint.textContent = modTransition.pendingModifier.dica || '';
          dom.transitionModHint.classList.toggle('hidden', !modTransition.pendingModifier.dica);
        }
      }
    }

    if (dom.modifierBox && dom.modifierText && dom.modifierHint) {
      const hasMod = Boolean(!modTransition.active && g.rules.modifierFreq > 0 && g.currentModifier);
      dom.modifierBox.classList.toggle('hidden', !hasMod);
      if (hasMod) {
        dom.modifierText.textContent = g.currentModifier.texto;
        dom.modifierHint.textContent = g.currentModifier.dica || '';
        dom.modifierHint.classList.toggle('hidden', !g.currentModifier.dica);
        if (flashModifier) {
          dom.modifierBox.classList.remove('c5-mod-flash');
          void dom.modifierBox.offsetWidth;
          dom.modifierBox.classList.add('c5-mod-flash');
        }
      }
    }

    renderPlayerFailsPanel(g);
    updateRingVisual();
  }

  function renderSummaryPhase(g) {
    const isPoints = g.rules.scoreMode === 'points';
    const isFailsByPlayer = g.rules.scoreMode === 'fails_by_player';

    if (dom.summaryTitle) {
      dom.summaryTitle.textContent =
        g.passes >= 20
          ? 'Ritmo Imparável!'
          : g.passes >= 10
            ? 'Grande Ronda à Mesa!'
            : 'Ronda Concluída!';
    }
    if (dom.summarySubtitle) {
      if (isPoints) {
        dom.summarySubtitle.textContent = `A mesa somou ${g.points} ${g.points === 1 ? 'ponto' : 'pontos'} nesta ronda (total da sessão: ${cState.sessionTally.totalPoints || 0} pts).`;
      } else if (isFailsByPlayer) {
        dom.summarySubtitle.textContent = `Modo Falhas por Jogador — ${g.passes} passagens e ${g.fails} ${g.fails === 1 ? 'falha' : 'falhas'} nesta ronda.`;
      } else {
        dom.summarySubtitle.textContent = `Modo Só Caos — ${g.passes} ${g.passes === 1 ? 'passagem' : 'passagens'} sem eliminações!`;
      }
    }

    if (dom.summaryGrid) {
      const cards = [
        { label: 'Passagens', value: g.passes, accent: false },
        { label: 'Falhas / Repetições', value: g.fails, accent: false },
        { label: 'Melhor Série', value: g.bestStreak, accent: false },
        { label: 'Categorias', value: g.categoriesPlayed, accent: false }
      ];
      if (g.rules.modifierFreq > 0) {
        cards.push({ label: 'Modificadores', value: g.modifiersActivated, accent: false });
      }
      if (isPoints) {
        cards.push({ label: 'Pontos da Ronda', value: g.points, accent: true });
      }

      dom.summaryGrid.innerHTML = cards
        .map(
          (c) => `
          <div class="c5-summary-stat ${c.accent ? 'is-accent' : ''}">
            <span class="c5-summary-val">${Hub.escapeHtml(String(c.value))}</span>
            <span class="c5-summary-lbl">${Hub.escapeHtml(c.label)}</span>
          </div>
        `
        )
        .join('');
    }

    // Breakdown de falhas por jogador no resumo
    if (dom.summaryPlayersWrap && dom.summaryPlayersList) {
      const players = Array.isArray(g.rules.players) ? g.rules.players : [];
      const showPlayersSummary = isFailsByPlayer && players.length > 0;
      dom.summaryPlayersWrap.classList.toggle('hidden', !showPlayersSummary);
      if (showPlayersSummary) {
        const sorted = [...players].sort((a, b) => {
          const fa = (g.playerFails && g.playerFails[a]) || 0;
          const fb = (g.playerFails && g.playerFails[b]) || 0;
          return fb - fa || a.localeCompare(b, 'pt');
        });
        dom.summaryPlayersList.innerHTML = sorted
          .map((name) => {
            const rFails = (g.playerFails && g.playerFails[name]) || 0;
            const sFails = (cState.sessionTally && cState.sessionTally.playerFails && cState.sessionTally.playerFails[name]) || 0;
            return `
              <div class="c5-summary-player-row">
                <span class="c5-summary-player-name">${Hub.escapeHtml(name)}</span>
                <span class="c5-summary-player-counts">
                  <strong>${rFails}</strong> ${rFails === 1 ? 'falha' : 'falhas'} na ronda
                  ${sFails > rFails ? `<span class="muted small">(${sFails} sessão)</span>` : ''}
                </span>
              </div>
            `;
          })
          .join('');
      }
    }

    if (dom.summaryMeta) {
      const modTxt = g.rules.modifierFreq > 0 ? `Modificador a cada ${g.rules.modifierFreq}` : 'Sem modificadores';
      dom.summaryMeta.textContent = `Temas: ${formatThemesLabel(g.rules.selectedThemes)} · ${g.rules.turnSeconds}s/turno · ${modTxt}`;
    }
  }

  /* ------------------------------------------------------------------------
     Navegação entre Ecrãs & Modal de Regras
     ------------------------------------------------------------------------ */
  function showSetupScreen() {
    Hub.hideAllScreens();
    cState.view = 'setup';
    if (dom.screenSetup) dom.screenSetup.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showGameScreen() {
    Hub.hideAllScreens();
    cState.view = 'game';
    if (dom.screenGame) dom.screenGame.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openArea() {
    if (cState.game && cState.game.active && cState.view === 'game') {
      // Se havia modificador pendente de uma transição interrompida por reload, aplica-o em pausa
      if (cState.game.pendingModifier) {
        cState.game.currentModifier = cState.game.pendingModifier;
        cState.game.pendingModifier = null;
        saveState();
      }
      turnTimer.durationMs = (cState.game.rules.turnSeconds || 5) * 1000;
      turnTimer.remainingMs =
        typeof cState.game.remainingMs === 'number'
          ? Math.max(0, Math.min(turnTimer.durationMs, cState.game.remainingMs))
          : turnTimer.durationMs;
      turnTimer.running = false;
      turnTimer.expired = turnTimer.remainingMs <= 0;
      turnTimer.failedPause = false;
      showGameScreen();
      renderGameScreen();
      return;
    }

    if (cState.game && cState.game.phase === 'summary' && cState.view === 'game') {
      showGameScreen();
      renderGameScreen();
      return;
    }

    showSetupScreen();
    renderSetupScreen();
  }

  function syncRulesModal(currentArea) {
    const locked = currentArea === 'cadeia5s' && isGameInProgress();
    if (dom.modalLockedSummary) {
      dom.modalLockedSummary.classList.toggle('hidden', !locked);
    }
    if (dom.modalControls) {
      dom.modalControls.classList.toggle('hidden', currentArea !== 'cadeia5s' || cState.view === 'setup');
    }
    if (locked && dom.modalLockedList && cState.game) {
      const r = cState.game.rules;
      const pills = [
        `🏷️ Temas: ${formatThemesLabel(r.selectedThemes)}`,
        `⏱ Turno: ${r.turnSeconds}s`,
        r.modifierFreq > 0 ? `⚡ Modificador: a cada ${r.modifierFreq}` : '⚡ Modificadores: Desligado',
        formatScoreModeLabel(r.scoreMode),
        r.playersMode === 'named' && r.players && r.players.length > 0
          ? `👥 ${r.players.length} jogadores`
          : '🌀 Roda Livre'
      ];
      dom.modalLockedList.innerHTML = pills
        .map((txt) => `<span class="locked-summary-pill">${Hub.escapeHtml(txt)}</span>`)
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     Associação de Eventos
     ------------------------------------------------------------------------ */
  function bindEvents() {
    if (dom.btnThemesAll) {
      dom.btnThemesAll.addEventListener('click', () => {
        if (isGameInProgress()) return;
        cState.setup.selectedThemes = ['all'];
        saveState();
        renderSetupScreen();
      });
    }

    if (dom.timerOptions) {
      dom.timerOptions.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isGameInProgress()) return;
          cState.setup.turnSeconds = Number(btn.dataset.c5Seconds) || 5;
          saveState();
          renderSetupScreen();
        });
      });
    }

    if (dom.modFreqOptions) {
      dom.modFreqOptions.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isGameInProgress()) return;
          cState.setup.modifierFreq = Number(btn.dataset.c5Modfreq) || 0;
          saveState();
          renderSetupScreen();
        });
      });
    }

    if (dom.scoreModeOptions) {
      dom.scoreModeOptions.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isGameInProgress()) return;
          const mode = btn.dataset.c5Score;
          if (!['chaos', 'fails_by_player', 'points'].includes(mode)) return;
          cState.setup.scoreMode = mode;
          if (mode === 'fails_by_player') {
            cState.setup.playersMode = 'named';
          }
          hideValidationError();
          saveState();
          renderSetupScreen();
        });
      });
    }

    if (dom.playersModeOptions) {
      dom.playersModeOptions.querySelectorAll('.segmented-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isGameInProgress()) return;
          const pmode = btn.dataset.c5Pmode === 'named' ? 'named' : 'free';
          cState.setup.playersMode = pmode;
          if (pmode === 'free' && cState.setup.scoreMode === 'fails_by_player') {
            cState.setup.scoreMode = 'chaos';
          }
          hideValidationError();
          saveState();
          renderSetupScreen();
        });
      });
    }

    if (dom.formAddPlayer) {
      dom.formAddPlayer.addEventListener('submit', (e) => {
        e.preventDefault();
        if (isGameInProgress()) return;
        const val = dom.inputPlayerName ? dom.inputPlayerName.value : '';
        if (addPlayerName(val) && dom.inputPlayerName) {
          dom.inputPlayerName.value = '';
          dom.inputPlayerName.focus();
        }
      });
    }

    if (dom.btnSetupClearScores) {
      dom.btnSetupClearScores.addEventListener('click', () => {
        if (isGameInProgress()) return;
        clearScoresAndFails();
      });
    }

    if (dom.toggleSound) {
      dom.toggleSound.addEventListener('change', (e) => {
        if (isGameInProgress()) return;
        cState.setup.sound = Boolean(e.target.checked);
        saveState();
        if (cState.setup.sound) {
          ensureAudioContext();
          sfxPass();
        }
      });
    }

    if (dom.toggleVibration) {
      dom.toggleVibration.addEventListener('change', (e) => {
        if (isGameInProgress()) return;
        cState.setup.vibration = Boolean(e.target.checked);
        saveState();
        if (cState.setup.vibration) triggerVibrate(25);
      });
    }

    if (dom.btnStart) {
      dom.btnStart.addEventListener('click', startNewRound);
    }

    if (dom.btnResume) {
      dom.btnResume.addEventListener('click', () => {
        if (!isGameInProgress()) return;
        cState.view = 'game';
        saveState();
        openArea();
      });
    }

    if (dom.btnDiscard) {
      dom.btnDiscard.addEventListener('click', () => {
        discardActiveRound();
        Hub.showToast('Ronda descartada. Já podes ajustar as configurações.', 'info');
      });
    }

    // Confirmação imediata na pausa de 2s do modificador
    if (dom.btnTransitionConfirm) {
      dom.btnTransitionConfirm.addEventListener('click', () => {
        ensureAudioContext();
        completeModifierTransition(true);
      });
    }

    // Controlos durante a ronda
    if (dom.btnPass) dom.btnPass.addEventListener('click', handlePass);
    if (dom.btnFail) dom.btnFail.addEventListener('click', handleFail);
    if (dom.btnNewCat) dom.btnNewCat.addEventListener('click', handleNewCategory);
    if (dom.btnPause) dom.btnPause.addEventListener('click', handlePauseToggle);
    if (dom.btnEndRound) dom.btnEndRound.addEventListener('click', handleEndRound);

    // Resumo final
    if (dom.btnSummaryNewRound) {
      dom.btnSummaryNewRound.addEventListener('click', startNewRound);
    }
    if (dom.btnSummaryChangeThemes) {
      dom.btnSummaryChangeThemes.addEventListener('click', () => {
        cState.game = null;
        cState.view = 'setup';
        saveState();
        showSetupScreen();
        renderSetupScreen();
      });
    }
    if (dom.btnSummaryClearScores) {
      dom.btnSummaryClearScores.addEventListener('click', clearScoresAndFails);
    }
    if (dom.btnSummaryHub) {
      dom.btnSummaryHub.addEventListener('click', () => {
        cState.game = null;
        cState.view = 'setup';
        saveState();
        Hub.openHubScreen();
      });
    }

    // Botões do modal de regras
    if (dom.btnModalSetup) {
      dom.btnModalSetup.addEventListener('click', () => {
        pauseTurnTimer(false);
        Hub.closeModal(dom.modalRules);
        showSetupScreen();
        renderSetupScreen();
      });
    }
    if (dom.btnModalNewGame) {
      dom.btnModalNewGame.addEventListener('click', () => {
        Hub.closeModal(dom.modalRules);
        discardActiveRound();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Arranque & Registo no Hub
     ------------------------------------------------------------------------ */
  async function init() {
    loadState();
    bindEvents();
    renderSetupScreen();

    Hub.registerCadeia5sController({
      open: openArea,
      isGameInProgress,
      isActivelyPlaying: () => isGameInProgress() && cState.view === 'game',
      pauseIfRunning: () => pauseTurnTimer(false),
      syncRulesModal
    });

    try {
      await loadDecks();
    } catch (err) {
      console.error('Erro ao carregar dados de Cadeia de 5 Segundos:', err);
      showValidationError('Não foi possível carregar as categorias. Verifica a ligação ou o servidor local.');
    }
  }

  init();
})();
