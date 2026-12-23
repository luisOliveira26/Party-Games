/* ==========================================================================
   Impostor — Jogo de Dedução (Cortina Anti-Relance, Temas, Discussão & Voto)
   ========================================================================== */

(() => {
  'use strict';

  const IMPOSTOR_STORAGE_KEY = 'party_hub_impostor_v1';
  const IMPOSTOR_FILES = {
    comida: './data/impostor/comida.json',
    memes: './data/impostor/memes.json',
    quotidiano: './data/impostor/quotidiano.json',
    cultura: './data/impostor/cultura.json'
  };
  const Hub = window.PartyHub;
  if (!Hub) return;

  let allWords = [];
  let availableThemes = [];
  let deckLoaded = false;
  let iState = createDefaultImpostorState();

  // Estado do gesto de arrasto da cortina
  const drag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    axis: null, // 'up' | 'side'
    maxDist: 235,
    didReveal: false,
    keyboardOpen: false
  };

  // Cronómetro de discussão
  const discTimer = {
    duration: 90,
    remainingMs: 90000,
    running: false,
    endTime: 0,
    expired: false,
    tenWarned: false,
    intervalId: null
  };

  const $ = (id) => document.getElementById(id);

  const dom = {
    screenSetup: $('screen-impostor-setup'),
    screenGame: $('screen-impostor-game'),

    // Setup
    resumeBanner: $('impostor-resume-banner'),
    resumeSubtitle: $('impostor-resume-subtitle'),
    btnResume: $('btn-impostor-resume'),
    btnDiscard: $('btn-impostor-discard'),

    playersCard: $('impostor-players-card'),
    btnPlayersMinus: $('btn-impostor-players-minus'),
    btnPlayersPlus: $('btn-impostor-players-plus'),
    playersCount: $('impostor-players-count'),
    playersList: $('impostor-players-list'),

    setupRulesCard: $('impostor-setup-rules-card'),
    lockBanner: $('impostor-lock-banner'),
    impostorCountHint: $('impostor-count-hint'),
    btnImpMinus: $('btn-impostor-count-minus'),
    btnImpPlus: $('btn-impostor-count-plus'),
    impCountDisplay: $('impostor-count-display'),

    themesSummary: $('impostor-themes-summary'),
    btnThemesAll: $('btn-impostor-themes-all'),
    btnThemeCustom: $('btn-impostor-theme-custom'),
    themeChips: $('impostor-theme-chips'),

    toggleHint: $('toggle-impostor-hint'),
    toggleRandomStarter: $('toggle-impostor-random-starter'),
    toggleTimer: $('toggle-impostor-timer'),
    timerDurationWrap: $('impostor-timer-duration-wrap'),
    timerPills: $('impostor-timer-pills'),

    validationError: $('impostor-validation-error'),
    btnStart: $('btn-impostor-start'),

    // Game Meta
    roundBadge: $('impostor-round-badge'),
    countsBadge: $('impostor-counts-badge'),

    // Phase Custom
    phaseCustom: $('impostor-phase-custom'),
    inputCustomWord: $('input-impostor-custom-word'),
    inputCustomHint: $('input-impostor-custom-hint'),
    customError: $('impostor-custom-error'),
    btnConfirmCustom: $('btn-impostor-confirm-custom'),

    // Phase Reveal (Drag Curtain)
    phaseReveal: $('impostor-phase-reveal'),
    revealProgress: $('impostor-reveal-progress'),
    revealPlayerName: $('impostor-reveal-player-name'),
    peekViewport: $('impostor-peek-viewport'),
    roleSecret: $('impostor-role-secret'),
    peekCurtain: $('impostor-peek-curtain'),
    curtainWho: $('impostor-curtain-who'),
    peekGateHint: $('impostor-peek-gate-hint'),
    btnNextPlayer: $('btn-impostor-next-player'),

    // Phase Discuss
    phaseDiscuss: $('impostor-phase-discuss'),
    discussThemeBadge: $('impostor-discuss-theme-badge'),
    starterBox: $('impostor-starter-box'),
    starterName: $('impostor-starter-name'),
    discussPlayers: $('impostor-discuss-players'),
    timerCard: $('impostor-timer-card'),
    timerDisplay: $('impostor-timer-display'),
    timerStatus: $('impostor-timer-status'),
    timerBadge: $('impostor-timer-badge'),
    timerBar: $('impostor-timer-bar'),
    timerExpired: $('impostor-timer-expired'),
    btnTimerToggle: $('btn-impostor-timer-toggle'),
    btnTimerReset: $('btn-impostor-timer-reset'),
    btnGoVote: $('btn-impostor-go-vote'),

    // Phase Vote
    phaseVote: $('impostor-phase-vote'),
    voteGrid: $('impostor-vote-grid'),
    btnConfirmVote: $('btn-impostor-confirm-vote'),
    btnTieDiscuss: $('btn-impostor-tie-discuss'),
    btnTieReveal: $('btn-impostor-tie-reveal'),

    // Phase Result
    phaseResult: $('impostor-phase-result'),
    resultIcon: $('impostor-result-icon'),
    resultBadge: $('impostor-result-badge'),
    resultTitle: $('impostor-result-title'),
    resultSubtitle: $('impostor-result-subtitle'),
    resultWord: $('impostor-result-word'),
    resultThemeHint: $('impostor-result-theme-hint'),
    resultImpostors: $('impostor-result-impostors'),
    btnNewRound: $('btn-impostor-new-round'),
    btnChangePlayers: $('btn-impostor-change-players'),
    btnResultHub: $('btn-impostor-result-hub'),

    // Rules Modal
    modalRules: $('modal-rules'),
    modalLockedSummary: $('modal-impostor-locked-summary'),
    modalLockedList: $('modal-impostor-locked-list'),
    modalControls: $('modal-impostor-controls'),
    btnModalSetup: $('btn-modal-impostor-setup'),
    btnModalNewGame: $('btn-modal-impostor-new-game')
  };

  /* ------------------------------------------------------------------------
     Estado Padrão & Persistência
     ------------------------------------------------------------------------ */
  function maxImpostorsFor(n) {
    return Math.max(1, Math.floor((n - 1) / 2));
  }

  function createDefaultImpostorState() {
    return {
      setup: {
        playerCount: 4,
        players: [{ name: '' }, { name: '' }, { name: '' }, { name: '' }],
        impostorCount: 1,
        sourceMode: 'all', // 'all' | 'themes' | 'personalizado'
        selectedThemes: ['all'],
        hintForImpostor: true,
        randomStarter: true,
        timerEnabled: true,
        timerDuration: 90
      },
      wordQueues: {},
      lastWordId: null,
      game: null,
      view: 'setup' // 'setup' | 'game'
    };
  }

  function loadImpostorState() {
    try {
      const raw = localStorage.getItem(IMPOSTOR_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const def = createDefaultImpostorState();
      iState = {
        ...def,
        ...parsed,
        setup: { ...def.setup, ...(parsed.setup || {}) },
        wordQueues: { ...(parsed.wordQueues || {}) }
      };
      syncImpostorSetupArrays();
    } catch (err) {
      console.warn('Não foi possível restaurar estado do Impostor:', err);
      iState = createDefaultImpostorState();
    }
  }

  function saveImpostorState() {
    try {
      localStorage.setItem(IMPOSTOR_STORAGE_KEY, JSON.stringify(iState));
    } catch (err) {
      console.warn('Falha ao guardar Impostor:', err);
    }
    Hub.refreshHubBadges();
  }

  function isImpostorInProgress() {
    return Boolean(iState.game && iState.game.active);
  }

  /* ------------------------------------------------------------------------
     Carregamento dos Temas JSON em /data/impostor/ (Um Ficheiro por Tema)
     ------------------------------------------------------------------------ */
  function normalizeThemeKey(str) {
    return String(str || 'geral')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '_');
  }

  function normalizeImpostorData(raw, defaultThemeKey = 'geral') {
    const items = [];
    if (Array.isArray(raw)) {
      raw.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          const temaKey = item.tema ? normalizeThemeKey(item.tema) : normalizeThemeKey(defaultThemeKey);
          items.push({
            ...item,
            temaKey,
            temaLabel: item.tema || Hub.formatThemeMeta(temaKey).label,
            _key: `${defaultThemeKey}:${idx}`
          });
        }
      });
      return items;
    }

    if (raw && typeof raw === 'object') {
      Object.entries(raw).forEach(([key, list]) => {
        if (!Array.isArray(list)) return;
        const temaKey = normalizeThemeKey(key);
        list.forEach((item, idx) => {
          if (item && typeof item === 'object') {
            items.push({
              ...item,
              temaKey,
              temaLabel: item.tema || Hub.formatThemeMeta(temaKey).label,
              _key: `${defaultThemeKey}:${temaKey}:${idx}`
            });
          }
        });
      });
    }
    return items;
  }

  async function loadImpostorDeck() {
    const entries = await Promise.all(
      Object.entries(IMPOSTOR_FILES).map(async ([themeKey, fileUrl]) => {
        const res = await fetch(fileUrl, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar ${fileUrl}`);
        const raw = await res.json();
        const normalized = normalizeImpostorData(raw, themeKey);
        if (normalized.length === 0) {
          throw new Error(`Ficheiro de temas vazio: ${fileUrl}`);
        }
        return normalized;
      })
    );

    allWords = entries.flat();
    const themeSet = new Set();
    allWords.forEach((w) => themeSet.add(w.temaKey));
    availableThemes = Array.from(themeSet);
    deckLoaded = true;
    renderImpostorThemePicker(isImpostorInProgress());
  }

  function getFilteredWords(sourceMode, selectedThemes) {
    if (sourceMode === 'themes' && Array.isArray(selectedThemes) && selectedThemes.length > 0 && !selectedThemes.includes('all')) {
      const allowed = new Set(selectedThemes);
      const filtered = allWords.filter((w) => allowed.has(w.temaKey));
      if (filtered.length > 0) return filtered;
    }
    return allWords;
  }

  function drawImpostorWord(sourceMode, selectedThemes) {
    const pool = getFilteredWords(sourceMode, selectedThemes);
    if (!pool.length) {
      return { _key: 'fallback', temaKey: 'comida', temaLabel: 'Comida', palavra: 'Francesinha', dica: 'Porto' };
    }

    const qKey = sourceMode === 'themes' && Array.isArray(selectedThemes)
      ? `themes:${[...selectedThemes].sort().join(',')}`
      : 'all';

    const validKeys = new Set(pool.map((w) => w._key));
    let queue = Array.isArray(iState.wordQueues[qKey])
      ? iState.wordQueues[qKey].filter((key) => validKeys.has(key))
      : [];

    let reshuffled = false;
    if (queue.length === 0) {
      queue = Hub.shuffleArray(pool.map((w) => w._key));
      if (queue.length > 1 && queue[0] === iState.lastWordId) {
        queue.push(queue.shift());
      }
      reshuffled = iState.lastWordId !== null;
    }

    const nextKey = queue.shift();
    iState.wordQueues[qKey] = queue;
    iState.lastWordId = nextKey;
    saveImpostorState();

    if (reshuffled) {
      Hub.showToast('🔀 Baralho do Impostor baralhado novamente!', 'warn');
    }

    return pool.find((w) => w._key === nextKey) || pool[0];
  }

  /* ------------------------------------------------------------------------
     Configuração Pré-Jogo (Bloqueada Após Iniciar)
     ------------------------------------------------------------------------ */
  function syncImpostorSetupArrays() {
    const s = iState.setup;
    s.playerCount = Hub.clamp(Number(s.playerCount) || 4, 3, 16);
    while (s.players.length < s.playerCount) {
      s.players.push({ name: '' });
    }
    if (s.players.length > s.playerCount) s.players.length = s.playerCount;

    const maxImp = maxImpostorsFor(s.playerCount);
    s.impostorCount = Hub.clamp(Number(s.impostorCount) || 1, 1, maxImp);
    s.timerDuration = [60, 90, 120].includes(Number(s.timerDuration)) ? Number(s.timerDuration) : 90;
  }

  function renderImpostorSetup() {
    syncImpostorSetupArrays();
    const s = iState.setup;
    const locked = isImpostorInProgress();
    const cfg = locked ? iState.game.rules : s;

    if (locked) {
      const g = iState.game;
      dom.resumeSubtitle.textContent = `Ronda ${g.roundNumber} • ${g.players.length} jogadores • ${g.impostorIndices.length} impostor(es)`;
      dom.resumeBanner.classList.remove('hidden');
    } else {
      dom.resumeBanner.classList.add('hidden');
    }

    dom.playersCard.classList.toggle('is-rules-locked', locked);
    dom.setupRulesCard.classList.toggle('is-rules-locked', locked);
    dom.lockBanner.classList.toggle('hidden', !locked);

    // Jogadores
    dom.playersCount.textContent = String(s.playerCount);
    dom.btnPlayersMinus.disabled = locked || s.playerCount <= 3;
    dom.btnPlayersPlus.disabled = locked || s.playerCount >= 16;

    dom.playersList.innerHTML = '';
    s.players.forEach((player, idx) => {
      const row = document.createElement('div');
      row.className = 'solo-player-row has-nickname-select';

      const num = document.createElement('span');
      num.className = 'solo-order-num';
      num.textContent = `${idx + 1}.`;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 24;
      input.disabled = locked;
      input.placeholder = `Jogador ${idx + 1}`;
      input.value = player.name;
      input.setAttribute('aria-label', `Nome do Jogador Impostor ${idx + 1}`);
      input.addEventListener('input', (e) => {
        player.name = e.target.value;
        saveImpostorState();
      });

      const nickSelect = Hub.createNicknameSelect(player.nicknameId || '', {
        disabled: locked,
        onChange: (nickId) => {
          player.nicknameId = nickId;
          saveImpostorState();
        },
        onRefresh: renderImpostorSetup
      });

      const orderBtns = document.createElement('div');
      orderBtns.className = 'order-btns';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'order-btn';
      upBtn.textContent = '↑';
      upBtn.disabled = locked || idx === 0;
      upBtn.addEventListener('click', () => {
        if (locked || idx === 0) return;
        [s.players[idx - 1], s.players[idx]] = [s.players[idx], s.players[idx - 1]];
        saveImpostorState();
        renderImpostorSetup();
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'order-btn';
      downBtn.textContent = '↓';
      downBtn.disabled = locked || idx === s.players.length - 1;
      downBtn.addEventListener('click', () => {
        if (locked || idx >= s.players.length - 1) return;
        [s.players[idx + 1], s.players[idx]] = [s.players[idx], s.players[idx + 1]];
        saveImpostorState();
        renderImpostorSetup();
      });

      orderBtns.appendChild(upBtn);
      orderBtns.appendChild(downBtn);
      row.appendChild(num);
      row.appendChild(input);
      row.appendChild(nickSelect);
      row.appendChild(orderBtns);
      dom.playersList.appendChild(row);
    });

    // Impostores
    const maxImp = maxImpostorsFor(s.playerCount);
    dom.impCountDisplay.textContent = String(cfg.impostorCount);
    dom.btnImpMinus.disabled = locked || cfg.impostorCount <= 1;
    dom.btnImpPlus.disabled = locked || cfg.impostorCount >= maxImp;
    dom.impostorCountHint.textContent = `Máximo ${maxImp} para ${s.playerCount} jogadores (mantém maioria de civis).`;

    // Temas
    renderImpostorThemePicker(locked);

    // Toggles
    dom.toggleHint.disabled = locked;
    dom.toggleHint.checked = Boolean(cfg.hintForImpostor);

    dom.toggleRandomStarter.disabled = locked;
    dom.toggleRandomStarter.checked = Boolean(cfg.randomStarter);

    dom.toggleTimer.disabled = locked;
    dom.toggleTimer.checked = Boolean(cfg.timerEnabled);
    dom.timerDurationWrap.classList.toggle('hidden', !cfg.timerEnabled);

    dom.timerPills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('active', Number(btn.dataset.seconds) === Number(cfg.timerDuration));
    });

    dom.validationError.classList.add('hidden');
  }

  function renderImpostorThemePicker(locked) {
    if (!dom.themeChips || !dom.btnThemesAll || !dom.btnThemeCustom) return;
    const cfg = locked && iState.game ? iState.game.rules : iState.setup;
    const mode = cfg.sourceMode || 'all';
    const selected = Array.isArray(cfg.selectedThemes) ? cfg.selectedThemes : ['all'];

    dom.btnThemesAll.disabled = locked;
    dom.btnThemesAll.classList.toggle('active', mode === 'all');
    dom.btnThemesAll.classList.toggle('is-selected', mode === 'all');

    dom.btnThemeCustom.disabled = locked;
    dom.btnThemeCustom.classList.toggle('active', mode === 'personalizado');
    dom.btnThemeCustom.classList.toggle('is-selected', mode === 'personalizado');

    dom.themeChips.innerHTML = '';
    availableThemes.forEach((themeKey) => {
      const meta = Hub.formatThemeMeta(themeKey);
      const isPicked = mode === 'themes' && selected.includes(themeKey);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn theme-chip ${isPicked ? 'active is-selected' : ''}`;
      btn.dataset.impostorTheme = themeKey;
      btn.disabled = locked;
      btn.textContent = `${meta.icon} ${meta.label}`;
      btn.addEventListener('click', () => {
        if (isImpostorInProgress()) return;
        let current = iState.setup.sourceMode === 'themes' && Array.isArray(iState.setup.selectedThemes)
          ? [...iState.setup.selectedThemes]
          : [];
        if (current.includes(themeKey)) {
          current = current.filter((t) => t !== themeKey);
        } else {
          current.push(themeKey);
        }
        if (current.length === 0 || current.length >= availableThemes.length) {
          iState.setup.sourceMode = 'all';
          iState.setup.selectedThemes = ['all'];
        } else {
          iState.setup.sourceMode = 'themes';
          iState.setup.selectedThemes = current;
        }
        saveImpostorState();
        renderImpostorThemePicker(false);
      });
      dom.themeChips.appendChild(btn);
    });

    if (mode === 'personalizado') {
      dom.themesSummary.textContent = 'Modo Personalizado: escreves a palavra secreta (e dica opcional) antes da ronda.';
    } else if (deckLoaded) {
      const count = getFilteredWords(mode, selected).length;
      dom.themesSummary.textContent = mode === 'all'
        ? `Todos os temas ativos (${count} palavras disponíveis).`
        : `${selected.length} ${selected.length === 1 ? 'tema selecionado' : 'temas selecionados'} (${count} palavras disponíveis).`;
    }
  }

  /* ------------------------------------------------------------------------
     Início de Partida & Preparação de Ronda
     ------------------------------------------------------------------------ */
  function startImpostorGame() {
    const s = iState.setup;
    if (s.sourceMode !== 'personalizado' && !deckLoaded) {
      Hub.showToast('A carregar os temas do Impostor...', 'warn');
      return;
    }

    const players = s.players.map((p, idx) => {
      const nick = Hub.getNicknameById ? Hub.getNicknameById(p.nicknameId) : null;
      return {
        id: `imp-p-${idx + 1}`,
        name: p.name.trim() || (nick ? nick.name : `Jogador ${idx + 1}`),
        nicknameId: nick ? nick.id : ''
      };
    });

    const rules = {
      impostorCount: Hub.clamp(s.impostorCount, 1, maxImpostorsFor(players.length)),
      sourceMode: s.sourceMode || 'all',
      selectedThemes: s.sourceMode === 'themes' && Array.isArray(s.selectedThemes) && s.selectedThemes.length > 0
        ? [...s.selectedThemes]
        : ['all'],
      hintForImpostor: Boolean(s.hintForImpostor),
      randomStarter: Boolean(s.randomStarter),
      timerEnabled: Boolean(s.timerEnabled),
      timerDuration: Number(s.timerDuration) || 90
    };

    iState.game = {
      active: true,
      roundNumber: 1,
      players,
      rules,
      phase: 'reveal', // 'custom' | 'reveal' | 'discuss' | 'vote' | 'result'
      wordEntry: null,
      impostorIndices: [],
      starterIndex: 0,
      revealIndex: 0,
      currentPlayerRevealed: false,
      selectedSuspectIndex: null,
      voteOutcome: null, // { suspectIndex, caughtImpostor, isTie }
      timerState: null
    };

    setupNewImpostorRound();
    switchImpostorScreen('game');
    Hub.showToast('🕵️ Partida de Impostor iniciada!', 'success');
  }

  function setupNewImpostorRound() {
    const g = iState.game;
    if (!g) return;

    stopDiscTimer();
    closeDragCurtain(true);

    // Sortear impostor(es) aleatoriamente
    const allIndices = g.players.map((_, idx) => idx);
    const shuffled = Hub.shuffleArray(allIndices);
    g.impostorIndices = shuffled.slice(0, g.rules.impostorCount).sort((a, b) => a - b);
    g.starterIndex = g.rules.randomStarter
      ? Math.floor(Math.random() * g.players.length)
      : (g.roundNumber - 1) % g.players.length;
    g.revealIndex = 0;
    g.currentPlayerRevealed = false;
    g.selectedSuspectIndex = null;
    g.voteOutcome = null;
    g.timerState = null;

    resetDiscTimer(g.rules.timerDuration, false);

    if (g.rules.sourceMode === 'personalizado') {
      g.wordEntry = null;
      g.phase = 'custom';
      dom.inputCustomWord.value = '';
      dom.inputCustomHint.value = '';
      dom.customError.classList.add('hidden');
    } else {
      g.wordEntry = drawImpostorWord(g.rules.sourceMode, g.rules.selectedThemes);
      g.phase = 'reveal';
    }

    saveImpostorState();
    renderImpostorGame();
  }

  function discardImpostorToSetup() {
    stopDiscTimer();
    Hub.stopConfetti();
    closeDragCurtain(true);
    iState.game = null;
    iState.view = 'setup';
    saveImpostorState();
    switchImpostorScreen('setup');
    renderImpostorSetup();
    Hub.showToast('Partida de Impostor terminada. Opções desbloqueadas!', 'info');
  }

  function switchImpostorScreen(viewName) {
    iState.view = viewName;
    Hub.hideAllScreens();
    dom.screenSetup.classList.toggle('hidden', viewName !== 'setup');
    dom.screenGame.classList.toggle('hidden', viewName !== 'game');
    if (viewName !== 'game' || (iState.game && iState.game.phase !== 'result')) {
      Hub.stopConfetti();
    }
    saveImpostorState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Cortina Anti-Relance (Pointer Events: Arrastar p/ Cima ou p/ Lado >= 60%)
     ------------------------------------------------------------------------ */
  function closeDragCurtain(instant = false) {
    drag.active = false;
    drag.pointerId = null;
    drag.axis = null;
    drag.didReveal = false;
    drag.keyboardOpen = false;

    if (!dom.peekCurtain || !dom.peekViewport) return;

    if (instant) {
      dom.peekCurtain.classList.add('is-dragging');
      dom.peekCurtain.style.transform = 'translate(0px, 0px)';
      void dom.peekCurtain.offsetHeight;
      dom.peekCurtain.classList.remove('is-dragging');
    } else {
      dom.peekCurtain.classList.remove('is-dragging');
      dom.peekCurtain.style.transform = 'translate(0px, 0px)';
    }

    dom.peekViewport.classList.remove('is-revealed');
    dom.roleSecret.setAttribute('aria-hidden', 'true');
  }

  function unlockNextPlayerButtonIfRevealed() {
    const g = iState.game;
    if (!g || g.phase !== 'reveal') return;
    if (!g.currentPlayerRevealed) {
      g.currentPlayerRevealed = true;
      saveImpostorState();
      updateRevealGateUI();
    }
  }

  function updateRevealGateUI() {
    const g = iState.game;
    if (!g || g.phase !== 'reveal') return;
    const isLast = g.revealIndex >= g.players.length - 1;
    dom.btnNextPlayer.classList.toggle('hidden', !g.currentPlayerRevealed);
    dom.btnNextPlayer.textContent = isLast
      ? '🗣️ Todos viram — Começar Discussão'
      : '✓ Já vi — Próximo Jogador';
    dom.peekGateHint.textContent = g.currentPlayerRevealed
      ? 'Papel visto e ocultado! Podes passar para o próximo passo.'
      : 'Arrasta a cortina até revelar o teu papel para desbloquear o botão abaixo.';
  }

  function initDragCurtain() {
    const curtain = dom.peekCurtain;
    if (!curtain) return;

    curtain.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      Hub.markUserInteraction();
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.axis = null;
      drag.didReveal = false;
      drag.maxDist = dom.peekViewport.offsetHeight || 235;

      curtain.classList.add('is-dragging');
      try {
        curtain.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar
      }
    });

    curtain.addEventListener('pointermove', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;

      const deltaUp = drag.startY - e.clientY;
      const deltaX = e.clientX - drag.startX;
      const absX = Math.abs(deltaX);

      // Escolhe direção (para cima ou para o lado) conforme o gesto natural do utilizador
      if (!drag.axis && (deltaUp > 10 || absX > 10)) {
        drag.axis = absX > Math.max(0, deltaUp) * 1.25 ? 'side' : 'up';
      }

      let ratio = 0;
      if (drag.axis === 'side') {
        const width = dom.peekViewport.offsetWidth || 320;
        const clampedX = Hub.clamp(deltaX, -width, width);
        curtain.style.transform = `translate(${clampedX}px, 0px)`;
        ratio = Math.abs(clampedX) / width;
      } else {
        const lift = Hub.clamp(deltaUp, 0, drag.maxDist);
        curtain.style.transform = `translate(0px, -${lift}px)`;
        ratio = lift / drag.maxDist;
      }

      // Revela ao atingir ~60% do curso (anti-olhar de relance!)
      if (ratio >= 0.58) {
        dom.peekViewport.classList.add('is-revealed');
        dom.roleSecret.setAttribute('aria-hidden', 'false');
        drag.didReveal = true;
      } else {
        dom.peekViewport.classList.remove('is-revealed');
        dom.roleSecret.setAttribute('aria-hidden', 'true');
      }
    });

    const releaseDrag = (e) => {
      if (!drag.active) return;
      if (e && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
      try {
        if (e && e.pointerId !== undefined) curtain.releasePointerCapture(e.pointerId);
      } catch {
        // Ignorar
      }
      const wasRevealed = drag.didReveal;
      // Fecha imediatamente ao soltar, cancelar ou perder o toque
      closeDragCurtain(false);
      if (wasRevealed) {
        unlockNextPlayerButtonIfRevealed();
      }
    };

    curtain.addEventListener('pointerup', releaseDrag);
    curtain.addEventListener('pointercancel', releaseDrag);
    curtain.addEventListener('lostpointercapture', releaseDrag);

    // Acessibilidade por teclado (manter Espaço/Enter premido para revelar, soltar para fechar)
    curtain.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (drag.keyboardOpen) return;
      Hub.markUserInteraction();
      drag.keyboardOpen = true;
      const lift = dom.peekViewport.offsetHeight || 235;
      curtain.style.transform = `translate(0px, -${lift}px)`;
      dom.peekViewport.classList.add('is-revealed');
      dom.roleSecret.setAttribute('aria-hidden', 'false');
    });

    const releaseKeyboard = () => {
      if (!drag.keyboardOpen) return;
      closeDragCurtain(false);
      unlockNextPlayerButtonIfRevealed();
    };

    curtain.addEventListener('keyup', (e) => {
      if (e.key === ' ' || e.key === 'Enter') releaseKeyboard();
    });
    curtain.addEventListener('blur', releaseKeyboard);
  }

  /* ------------------------------------------------------------------------
     Cronómetro de Discussão (Opcional: 60s / 90s / 120s)
     ------------------------------------------------------------------------ */
  function formatClock(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function stopDiscTimer() {
    if (discTimer.intervalId) {
      clearInterval(discTimer.intervalId);
      discTimer.intervalId = null;
    }
  }

  function syncDiscTimerToState() {
    if (!iState.game) return;
    iState.game.timerState = {
      duration: discTimer.duration,
      remainingMs: discTimer.remainingMs,
      running: discTimer.running,
      endTime: discTimer.endTime,
      expired: discTimer.expired,
      tenWarned: discTimer.tenWarned
    };
    saveImpostorState();
  }

  function resetDiscTimer(seconds, persist = true) {
    stopDiscTimer();
    discTimer.duration = seconds;
    discTimer.remainingMs = seconds * 1000;
    discTimer.running = false;
    discTimer.endTime = 0;
    discTimer.expired = false;
    discTimer.tenWarned = false;
    if (persist) syncDiscTimerToState();
    updateDiscTimerUI();
  }

  function restoreDiscTimerFromState() {
    const g = iState.game;
    if (!g || !g.rules.timerEnabled) return;
    const saved = g.timerState;
    if (!saved) {
      resetDiscTimer(g.rules.timerDuration, false);
      return;
    }
    stopDiscTimer();
    discTimer.duration = saved.duration || g.rules.timerDuration;
    discTimer.tenWarned = Boolean(saved.tenWarned);

    if (saved.expired) {
      discTimer.remainingMs = 0;
      discTimer.running = false;
      discTimer.expired = true;
      updateDiscTimerUI();
      return;
    }
    if (saved.running && saved.endTime) {
      const left = saved.endTime - Date.now();
      if (left <= 0) {
        discTimer.remainingMs = 0;
        discTimer.running = false;
        discTimer.expired = true;
        syncDiscTimerToState();
      } else {
        discTimer.remainingMs = left;
        discTimer.running = true;
        discTimer.endTime = saved.endTime;
        discTimer.expired = false;
        discTimer.intervalId = setInterval(tickDiscTimer, 150);
      }
      updateDiscTimerUI();
      return;
    }
    discTimer.remainingMs = Hub.clamp(saved.remainingMs || discTimer.duration * 1000, 0, discTimer.duration * 1000);
    discTimer.running = false;
    discTimer.expired = discTimer.remainingMs <= 0;
    updateDiscTimerUI();
  }

  function toggleDiscTimer() {
    Hub.markUserInteraction();
    if (discTimer.expired) {
      resetDiscTimer(discTimer.duration, false);
    }
    if (discTimer.running) {
      discTimer.remainingMs = Math.max(0, discTimer.endTime - Date.now());
      discTimer.running = false;
      discTimer.endTime = 0;
      stopDiscTimer();
    } else {
      discTimer.running = true;
      discTimer.expired = false;
      discTimer.endTime = Date.now() + discTimer.remainingMs;
      stopDiscTimer();
      discTimer.intervalId = setInterval(tickDiscTimer, 150);
    }
    syncDiscTimerToState();
    updateDiscTimerUI();
  }

  function tickDiscTimer() {
    if (!discTimer.running) return;
    const left = discTimer.endTime - Date.now();
    if (left <= 0) {
      discTimer.remainingMs = 0;
      discTimer.running = false;
      discTimer.endTime = 0;
      discTimer.expired = true;
      stopDiscTimer();
      syncDiscTimerToState();
      updateDiscTimerUI();
      Hub.playTone(587.33, 0.18, 0.0, 'triangle', 0.18);
      Hub.playTone(440.0, 0.35, 0.2, 'sawtooth', 0.16);
      Hub.vibrateDevice([240, 100, 240]);
      Hub.showToast('⏰ Tempo de discussão terminado! Passem à votação!', 'warn');
    } else {
      discTimer.remainingMs = left;
      if (!discTimer.tenWarned && left <= 10000) {
        discTimer.tenWarned = true;
        Hub.playTone(783.99, 0.12, 0, 'triangle', 0.14);
        syncDiscTimerToState();
      }
      updateDiscTimerUI();
    }
  }

  function updateDiscTimerUI() {
    const pct = discTimer.duration > 0 ? Hub.clamp((discTimer.remainingMs / (discTimer.duration * 1000)) * 100, 0, 100) : 0;
    const secLeft = Math.ceil(discTimer.remainingMs / 1000);
    dom.timerDisplay.textContent = formatClock(discTimer.remainingMs);
    dom.timerBar.style.width = `${pct}%`;
    dom.timerBadge.textContent = `${discTimer.duration}s`;

    dom.timerCard.classList.remove('timer-warning', 'timer-danger', 'timer-expired');
    if (discTimer.expired) {
      dom.timerCard.classList.add('timer-expired');
      dom.timerStatus.textContent = 'Esgotado';
      dom.btnTimerToggle.textContent = '▶ Recomeçar';
    } else if (discTimer.running) {
      if (secLeft <= 10) dom.timerCard.classList.add('timer-danger');
      else if (secLeft <= 20) dom.timerCard.classList.add('timer-warning');
      dom.timerStatus.textContent = 'A contar...';
      dom.btnTimerToggle.textContent = '⏸ Pausar';
    } else {
      dom.timerStatus.textContent = discTimer.remainingMs < discTimer.duration * 1000 ? 'Em pausa' : 'Pronto';
      dom.btnTimerToggle.textContent = discTimer.remainingMs < discTimer.duration * 1000 ? '▶ Retomar' : '▶ Iniciar';
    }
    dom.timerExpired.classList.toggle('hidden', !discTimer.expired);
  }

  /* ------------------------------------------------------------------------
     Renderização do Jogo Impostor
     ------------------------------------------------------------------------ */
  function renderImpostorGame() {
    const g = iState.game;
    if (!g) {
      switchImpostorScreen('setup');
      renderImpostorSetup();
      return;
    }

    const totalPlayers = g.players.length;
    const impCount = g.impostorIndices.length;
    const civCount = totalPlayers - impCount;
    dom.roundBadge.textContent = `Ronda ${g.roundNumber}`;
    dom.countsBadge.textContent = `${civCount} ${civCount === 1 ? 'Civil' : 'Civis'} · ${impCount} ${impCount === 1 ? 'Impostor' : 'Impostores'}`;

    [
      dom.phaseCustom,
      dom.phaseReveal,
      dom.phaseDiscuss,
      dom.phaseVote,
      dom.phaseResult
    ].forEach((el) => el.classList.add('hidden'));

    if (g.phase === 'custom') {
      dom.phaseCustom.classList.remove('hidden');
      return;
    }

    if (g.phase === 'reveal') {
      dom.phaseReveal.classList.remove('hidden');
      closeDragCurtain(true);

      const player = g.players[g.revealIndex];
      const isImpostor = g.impostorIndices.includes(g.revealIndex);
      const word = g.wordEntry;
      const themeMeta = word.temaKey === 'personalizado'
        ? { icon: '✏️', label: 'Personalizado' }
        : Hub.formatThemeMeta(word.temaKey);

      dom.revealProgress.textContent = `Jogador ${g.revealIndex + 1} de ${totalPlayers}`;
      dom.revealPlayerName.textContent = player.name;
      dom.curtainWho.textContent = `Só ${player.name} pode ver`;

      if (isImpostor) {
        const showHint = g.rules.hintForImpostor;
        const hintHtml = showHint
          ? `
            <span class="badge badge-subtle">${themeMeta.icon} Tema: ${Hub.escapeHtml(word.temaLabel || themeMeta.label)}</span>
            ${word.dica ? `<div class="impostor-hint-pill">💡 Dica: ${Hub.escapeHtml(word.dica)}</div>` : '<span class="muted small">Sem dica adicional nesta ronda.</span>'}
          `
          : '';
        dom.roleSecret.innerHTML = `
          <span class="badge impostor-role-badge-spy">SEGREDO</span>
          <div class="impostor-secret-spy-title">🕵️ IMPOSTOR</div>
          ${hintHtml}
          <p class="muted small">Não sabes a palavra secreta — improvisa e passa despercebido!</p>
        `;
      } else {
        dom.roleSecret.innerHTML = `
          <span class="badge impostor-role-badge-civil">🛡️ CIVIL</span>
          <span class="badge badge-subtle">${themeMeta.icon} ${Hub.escapeHtml(word.temaLabel || themeMeta.label)}</span>
          <div class="impostor-secret-word">${Hub.escapeHtml(word.palavra)}</div>
          <p class="muted small">Dá pistas subtis sem entregar a palavra ao impostor!</p>
        `;
      }

      updateRevealGateUI();
      return;
    }

    if (g.phase === 'discuss') {
      dom.phaseDiscuss.classList.remove('hidden');
      const word = g.wordEntry;
      const themeMeta = word.temaKey === 'personalizado'
        ? { icon: '✏️', label: 'Personalizado' }
        : Hub.formatThemeMeta(word.temaKey);

      dom.discussThemeBadge.textContent = `${themeMeta.icon} Tema: ${word.temaLabel || themeMeta.label}`;
      const starter = g.players[g.starterIndex % g.players.length];
      dom.starterName.textContent = starter.name;
      dom.starterBox.classList.remove('hidden');

      dom.discussPlayers.innerHTML = '';
      g.players.forEach((p, idx) => {
        const chip = document.createElement('span');
        chip.className = `balance-chip ${idx === g.starterIndex ? 'is-active' : ''}`;
        chip.innerHTML = `${idx === g.starterIndex ? '🗣️ ' : ''}${Hub.escapeHtml(p.name)}`;
        dom.discussPlayers.appendChild(chip);
      });

      dom.timerCard.classList.toggle('hidden', !g.rules.timerEnabled);
      if (g.rules.timerEnabled) {
        restoreDiscTimerFromState();
      }
      return;
    }

    if (g.phase === 'vote') {
      dom.phaseVote.classList.remove('hidden');
      dom.voteGrid.innerHTML = '';
      g.players.forEach((p, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `impostor-vote-btn ${g.selectedSuspectIndex === idx ? 'is-selected' : ''}`;
        btn.dataset.suspectIndex = String(idx);
        btn.textContent = p.name;
        btn.addEventListener('click', () => {
          g.selectedSuspectIndex = idx;
          saveImpostorState();
          renderImpostorGame();
        });
        dom.voteGrid.appendChild(btn);
      });

      const hasPick = typeof g.selectedSuspectIndex === 'number' && g.players[g.selectedSuspectIndex];
      dom.btnConfirmVote.disabled = !hasPick;
      dom.btnConfirmVote.textContent = hasPick
        ? `✓ Revelar Suspeito: ${g.players[g.selectedSuspectIndex].name}`
        : '✓ Seleciona um Jogador';
      return;
    }

    if (g.phase === 'result') {
      dom.phaseResult.classList.remove('hidden');
      const outcome = g.voteOutcome;
      const word = g.wordEntry;
      const themeMeta = word.temaKey === 'personalizado'
        ? { icon: '✏️', label: 'Personalizado' }
        : Hub.formatThemeMeta(word.temaKey);

      const impostorNames = g.impostorIndices.map((idx) => g.players[idx].name);

      if (outcome && outcome.caughtImpostor) {
        dom.resultIcon.textContent = '🛡️';
        dom.resultTitle.textContent = 'Civis Venceram!';
        dom.resultTitle.style.color = '#16a34a';
        dom.resultSubtitle.textContent = `Acertaram! ${g.players[outcome.suspectIndex].name} era mesmo Impostor!`;
      } else if (outcome && outcome.isTie) {
        dom.resultIcon.textContent = '🕵️';
        dom.resultTitle.textContent = 'Impostor(es) Venceram!';
        dom.resultTitle.style.color = '#f43f5e';
        dom.resultSubtitle.textContent = 'Houve empate na votação e o(s) Impostor(es) conseguiram escapar!';
      } else {
        const accused = outcome && g.players[outcome.suspectIndex] ? g.players[outcome.suspectIndex].name : 'um Civil';
        dom.resultIcon.textContent = '🕵️';
        dom.resultTitle.textContent = 'Impostor(es) Venceram!';
        dom.resultTitle.style.color = '#f43f5e';
        dom.resultSubtitle.textContent = `${accused} era inocente (Civil)! O(s) Impostor(es) enganaram a mesa!`;
      }

      dom.resultWord.textContent = word.palavra;
      dom.resultThemeHint.textContent = word.dica
        ? `${themeMeta.icon} ${word.temaLabel || themeMeta.label} · Dica: ${word.dica}`
        : `${themeMeta.icon} ${word.temaLabel || themeMeta.label}`;

      dom.resultImpostors.innerHTML = impostorNames
        .map((n) => `<span class="badge impostor-role-badge-spy">🕵️ ${Hub.escapeHtml(n)}</span>`)
        .join('');

      Hub.startConfetti();
    }
  }

  /* ------------------------------------------------------------------------
     Modal de Regras Contextual
     ------------------------------------------------------------------------ */
  function syncRulesModal(currentHubArea) {
    const inImp = currentHubArea === 'impostor';
    const locked = inImp && isImpostorInProgress();
    dom.modalLockedSummary.classList.toggle('hidden', !locked);
    dom.modalControls.classList.toggle('hidden', !inImp || iState.view === 'setup');

    if (locked) {
      const r = iState.game.rules;
      let themesTxt = '✨ Temas: Todos';
      if (r.sourceMode === 'personalizado') themesTxt = '✏️ Personalizado';
      else if (r.sourceMode === 'themes') themesTxt = `🏷️ ${r.selectedThemes.map((k) => Hub.formatThemeMeta(k).label).join(', ')}`;

      const pills = [
        `👥 ${iState.game.players.length} jogadores (${r.impostorCount} imp.)`,
        themesTxt,
        r.hintForImpostor ? '💡 Dica: On' : '💡 Dica: Off',
        r.timerEnabled ? `⏱ Debate: ${r.timerDuration}s` : '⏱ Sem cronómetro'
      ];
      dom.modalLockedList.innerHTML = pills
        .map((txt) => `<span class="locked-summary-pill">${Hub.escapeHtml(txt)}</span>`)
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     Associação de Eventos
     ------------------------------------------------------------------------ */
  function bindImpostorEvents() {
    initDragCurtain();

    dom.btnResume.addEventListener('click', () => {
      if (!iState.game) return;
      switchImpostorScreen('game');
      renderImpostorGame();
    });
    dom.btnDiscard.addEventListener('click', discardImpostorToSetup);

    // Jogadores
    dom.btnPlayersMinus.addEventListener('click', () => {
      if (isImpostorInProgress()) return;
      iState.setup.playerCount = Hub.clamp(iState.setup.playerCount - 1, 3, 16);
      syncImpostorSetupArrays();
      saveImpostorState();
      renderImpostorSetup();
    });
    dom.btnPlayersPlus.addEventListener('click', () => {
      if (isImpostorInProgress()) return;
      iState.setup.playerCount = Hub.clamp(iState.setup.playerCount + 1, 3, 16);
      syncImpostorSetupArrays();
      saveImpostorState();
      renderImpostorSetup();
    });

    // Nº de Impostores
    dom.btnImpMinus.addEventListener('click', () => {
      if (isImpostorInProgress()) return;
      iState.setup.impostorCount = Math.max(1, iState.setup.impostorCount - 1);
      saveImpostorState();
      renderImpostorSetup();
    });
    dom.btnImpPlus.addEventListener('click', () => {
      if (isImpostorInProgress()) return;
      const maxImp = maxImpostorsFor(iState.setup.playerCount);
      iState.setup.impostorCount = Math.min(maxImp, iState.setup.impostorCount + 1);
      saveImpostorState();
      renderImpostorSetup();
    });

    // Temas: Todos / Personalizado
    dom.btnThemesAll.addEventListener('click', () => {
      if (isImpostorInProgress()) return;
      iState.setup.sourceMode = 'all';
      iState.setup.selectedThemes = ['all'];
      saveImpostorState();
      renderImpostorThemePicker(false);
    });
    dom.btnThemeCustom.addEventListener('click', () => {
      if (isImpostorInProgress()) return;
      iState.setup.sourceMode = 'personalizado';
      iState.setup.selectedThemes = [];
      saveImpostorState();
      renderImpostorThemePicker(false);
    });

    // Opções
    dom.toggleHint.addEventListener('change', (e) => {
      if (isImpostorInProgress()) return;
      iState.setup.hintForImpostor = e.target.checked;
      saveImpostorState();
    });
    dom.toggleRandomStarter.addEventListener('change', (e) => {
      if (isImpostorInProgress()) return;
      iState.setup.randomStarter = e.target.checked;
      saveImpostorState();
    });
    dom.toggleTimer.addEventListener('change', (e) => {
      if (isImpostorInProgress()) return;
      iState.setup.timerEnabled = e.target.checked;
      dom.timerDurationWrap.classList.toggle('hidden', !e.target.checked);
      saveImpostorState();
    });
    dom.timerPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || btn.disabled || isImpostorInProgress()) return;
      iState.setup.timerDuration = Number(btn.dataset.seconds) || 90;
      saveImpostorState();
      renderImpostorSetup();
    });

    // Começar
    dom.btnStart.addEventListener('click', startImpostorGame);

    // Palavra Personalizada
    dom.btnConfirmCustom.addEventListener('click', () => {
      const word = dom.inputCustomWord.value.trim();
      const hint = dom.inputCustomHint.value.trim();
      if (!word) {
        dom.customError.textContent = 'Insere a palavra secreta antes de continuar.';
        dom.customError.classList.remove('hidden');
        return;
      }
      dom.customError.classList.add('hidden');
      iState.game.wordEntry = {
        id: Date.now(),
        temaKey: 'personalizado',
        temaLabel: 'Personalizado',
        palavra: word,
        dica: hint
      };
      iState.game.phase = 'reveal';
      saveImpostorState();
      renderImpostorGame();
    });

    // Próximo jogador na revelação
    dom.btnNextPlayer.addEventListener('click', () => {
      const g = iState.game;
      if (!g || g.phase !== 'reveal' || !g.currentPlayerRevealed) return;
      closeDragCurtain(true);

      if (g.revealIndex < g.players.length - 1) {
        g.revealIndex += 1;
        g.currentPlayerRevealed = false;
        saveImpostorState();
        Hub.playTone(440, 0.08, 0, 'sine', 0.1);
        renderImpostorGame();
      } else {
        g.phase = 'discuss';
        resetDiscTimer(g.rules.timerDuration, true);
        saveImpostorState();
        Hub.playSuccessSound();
        renderImpostorGame();
      }
    });

    // Discussão & Timer
    dom.btnTimerToggle.addEventListener('click', toggleDiscTimer);
    dom.btnTimerReset.addEventListener('click', () => resetDiscTimer(discTimer.duration, true));

    dom.btnGoVote.addEventListener('click', () => {
      if (!iState.game) return;
      stopDiscTimer();
      discTimer.running = false;
      syncDiscTimerToState();
      iState.game.phase = 'vote';
      iState.game.selectedSuspectIndex = null;
      saveImpostorState();
      renderImpostorGame();
    });

    function recordImpostorRoundHistory(g) {
      if (!g || typeof Hub.recordGameHistory !== 'function') return;
      const impSet = new Set(g.impostorIndices || []);
      const civilianPlayers = g.players.filter((_, idx) => !impSet.has(idx));
      const impostorPlayers = g.players.filter((_, idx) => impSet.has(idx));
      const civilians = civilianPlayers.map((p) => p.name);
      const impostors = impostorPlayers.map((p) => p.name);
      const civiliansWon = Boolean(g.voteOutcome && g.voteOutcome.caughtImpostor);
      const impLabel = impostors.length > 1 ? 'Impostores' : 'Impostor';
      const participants = [
        {
          name: 'Civis',
          color: '#10b981',
          points: civiliansWon ? 1 : 0,
          pointsLabel: civiliansWon ? '1 pt (Vitória)' : '0 pts',
          members: civilians,
          memberDetails: civilianPlayers.map((p) => ({ name: p.name, nicknameId: p.nicknameId || '' })),
          isWinner: civiliansWon
        },
        {
          name: impLabel,
          color: '#ef4444',
          points: civiliansWon ? 0 : 1,
          pointsLabel: civiliansWon ? '0 pts' : '1 pt (Vitória)',
          members: impostors,
          memberDetails: impostorPlayers.map((p) => ({ name: p.name, nicknameId: p.nicknameId || '' })),
          isWinner: !civiliansWon
        }
      ].sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0));

      Hub.recordGameHistory({
        gameId: 'impostor',
        gameName: 'Impostor',
        gameIcon: '🕵️',
        winnerLabel: civiliansWon ? 'Civis' : impLabel,
        winnerColor: civiliansWon ? '#10b981' : '#ef4444',
        winnerPointsLabel: g.wordEntry && g.wordEntry.palavra ? `Palavra: ${g.wordEntry.palavra}` : '1 pt',
        summary: `Ronda ${g.roundNumber} · ${g.players.length} jogadores`,
        participants
      });
    }

    // Votação & Empate
    dom.btnConfirmVote.addEventListener('click', () => {
      const g = iState.game;
      if (!g || typeof g.selectedSuspectIndex !== 'number') return;
      const caught = g.impostorIndices.includes(g.selectedSuspectIndex);
      g.voteOutcome = {
        suspectIndex: g.selectedSuspectIndex,
        caughtImpostor: caught,
        isTie: false
      };
      g.phase = 'result';
      saveImpostorState();
      recordImpostorRoundHistory(g);
      if (caught) Hub.playVictoryFanfare();
      else Hub.playTone(311.13, 0.28, 0, 'sawtooth', 0.14);
      Hub.vibrateDevice([100, 70, 200]);
      renderImpostorGame();
    });

    dom.btnTieDiscuss.addEventListener('click', () => {
      if (!iState.game) return;
      iState.game.phase = 'discuss';
      iState.game.selectedSuspectIndex = null;
      saveImpostorState();
      renderImpostorGame();
      Hub.showToast('⚖️ Empate! Voltem ao debate para desempatar.', 'warn');
    });

    dom.btnTieReveal.addEventListener('click', () => {
      if (!iState.game) return;
      iState.game.voteOutcome = { suspectIndex: null, caughtImpostor: false, isTie: true };
      iState.game.phase = 'result';
      saveImpostorState();
      recordImpostorRoundHistory(iState.game);
      Hub.playTone(311.13, 0.28, 0, 'sawtooth', 0.14);
      renderImpostorGame();
    });

    // Revelação Final
    dom.btnNewRound.addEventListener('click', () => {
      if (!iState.game) return;
      Hub.stopConfetti();
      iState.game.roundNumber += 1;
      setupNewImpostorRound();
      Hub.showToast(`🔄 Ronda ${iState.game.roundNumber} pronta!`, 'success');
    });

    dom.btnChangePlayers.addEventListener('click', discardImpostorToSetup);
    dom.btnResultHub.addEventListener('click', () => Hub.openHubScreen());

    // Modal Regras
    dom.btnModalSetup.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      if (discTimer.running) toggleDiscTimer();
      switchImpostorScreen('setup');
      renderImpostorSetup();
    });
    dom.btnModalNewGame.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      discardImpostorToSetup();
    });
  }

  /* ------------------------------------------------------------------------
     Registo no Hub & Inicialização
     ------------------------------------------------------------------------ */
  async function initImpostor() {
    loadImpostorState();
    bindImpostorEvents();

    try {
      await loadImpostorDeck();
    } catch (err) {
      console.error('Erro ao carregar os temas em /data/impostor/:', err);
    }

    Hub.registerImpostorController({
      open() {
        if (iState.game && iState.game.active && iState.view === 'game') {
          switchImpostorScreen('game');
          renderImpostorGame();
        } else {
          switchImpostorScreen('setup');
          renderImpostorSetup();
        }
      },
      isGameInProgress: isImpostorInProgress,
      isActivelyPlaying() {
        return isImpostorInProgress() && iState.view === 'game' && iState.game.phase !== 'result';
      },
      syncRulesModal
    });
  }

  initImpostor();
})();
