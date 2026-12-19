/* ==========================================================================
   Na Escala (0–20) — Estilo Wavelength (Solo & Equipas, Mostrador SVG 0–20)
   ========================================================================== */

(() => {
  'use strict';

  const ESCALA_STORAGE_KEY = 'party_hub_escala_v1';
  const Hub = window.PartyHub;
  if (!Hub) return;

  const SCALE_FILES = {
    imperdoavel: './data/escala/imperdoavel.json',
    dia_a_dia: './data/escala/dia_a_dia.json',
    comida: './data/escala/comida.json',
    festas: './data/escala/festas.json',
    memes: './data/escala/memes.json',
    cultura_pop: './data/escala/cultura_pop.json'
  };

  let allScales = [];
  let availableEscalaThemes = [];
  let decksLoaded = false;
  let eState = createDefaultEscalaState();
  let currentVoteValue = 10;

  const $ = (id) => document.getElementById(id);

  const dom = {
    screenSetup: $('screen-escala-setup'),
    screenGame: $('screen-escala-game'),
    screenVictory: $('screen-escala-victory'),

    // Setup
    resumeBanner: $('escala-resume-banner'),
    resumeSubtitle: $('escala-resume-subtitle'),
    btnResume: $('btn-escala-resume'),
    btnDiscard: $('btn-escala-discard'),

    setupRulesCard: $('escala-setup-rules-card'),
    lockBanner: $('escala-lock-banner'),
    btnModeSolo: $('btn-escala-mode-solo'),
    btnModeTeams: $('btn-escala-mode-teams'),
    themesSummary: $('escala-themes-summary'),
    btnThemesAll: $('btn-escala-themes-all'),
    btnThemeCustom: $('btn-escala-theme-custom'),
    themeChips: $('escala-theme-chips'),
    targetPresets: $('escala-target-presets'),
    inputTarget: $('input-escala-target'),

    soloCard: $('escala-solo-card'),
    btnSoloMinus: $('btn-escala-solo-minus'),
    btnSoloPlus: $('btn-escala-solo-plus'),
    soloCount: $('escala-solo-count'),
    soloPlayersList: $('escala-solo-players-list'),

    teamsCard: $('escala-teams-card'),
    btnTeamsMinus: $('btn-escala-teams-minus'),
    btnTeamsPlus: $('btn-escala-teams-plus'),
    teamsCount: $('escala-teams-count'),
    teamsList: $('escala-teams-list'),
    btnTPlayersMinus: $('btn-escala-tplayers-minus'),
    btnTPlayersPlus: $('btn-escala-tplayers-plus'),
    tPlayersCount: $('escala-tplayers-count'),
    btnDistAuto: $('btn-escala-dist-auto'),
    btnDistManual: $('btn-escala-dist-manual'),
    btnShuffle: $('btn-escala-shuffle'),
    teamBalance: $('escala-team-balance'),
    teamPlayersList: $('escala-team-players-list'),

    validationError: $('escala-validation-error'),
    btnStart: $('btn-escala-start'),

    // Game
    roundBadge: $('escala-round-badge'),
    targetBadge: $('escala-target-badge'),
    scoreboard: $('escala-scoreboard'),
    activeScaleBanner: $('escala-active-scale-banner'),
    scaleBannerEyebrow: $('escala-scale-banner-eyebrow'),
    bannerLeft: $('escala-banner-left'),
    bannerRight: $('escala-banner-right'),

    phaseCustom: $('escala-phase-custom'),
    inputCustomLeft: $('input-custom-left'),
    inputCustomRight: $('input-custom-right'),
    customError: $('escala-custom-error'),
    btnConfirmCustom: $('btn-escala-confirm-custom'),

    phaseNarratorPass: $('escala-phase-narrator-pass'),
    narratorTeamPill: $('escala-narrator-team-pill'),
    narratorPassName: $('escala-narrator-pass-name'),
    narratorPassInline: $('escala-narrator-pass-inline'),
    btnShowSecret: $('btn-escala-show-secret'),

    phaseNarratorSecret: $('escala-phase-narrator-secret'),
    secretNarratorName: $('escala-secret-narrator-name'),
    secretNumberValue: $('escala-secret-number-value'),
    secretDialMount: $('escala-secret-dial-mount'),
    btnHideSecret: $('btn-escala-hide-secret'),

    phaseVoterPass: $('escala-phase-voter-pass'),
    voterProgress: $('escala-voter-progress'),
    clueReminder: $('escala-clue-reminder'),
    voterPassName: $('escala-voter-pass-name'),
    btnOpenVote: $('btn-escala-open-vote'),

    phaseVote: $('escala-phase-vote'),
    voteActorBadge: $('escala-vote-actor-badge'),
    voteHeading: $('escala-vote-heading'),
    voteSubtitle: $('escala-vote-subtitle'),
    voteDialMount: $('escala-vote-dial-mount'),
    btnDialMinus: $('btn-dial-minus'),
    btnDialPlus: $('btn-dial-plus'),
    dialCurrentValue: $('dial-current-value'),
    voteSlider: $('escala-vote-slider'),
    btnSubmitVote: $('btn-escala-submit-vote'),

    phaseReveal: $('escala-phase-reveal'),
    revealSecretNum: $('escala-reveal-secret-num'),
    revealDialMount: $('escala-reveal-dial-mount'),
    revealResults: $('escala-reveal-results'),
    btnNextRound: $('btn-escala-next-round'),

    // Victory
    victoryWinner: $('escala-victory-winner'),
    victorySubtitle: $('escala-victory-subtitle'),
    victoryPodium: $('escala-victory-podium'),
    btnPlayAgain: $('btn-escala-play-again'),
    btnVictorySetup: $('btn-escala-victory-setup'),
    btnVictoryHub: $('btn-escala-victory-hub'),

    // Rules Modal (Escala section)
    modalRules: $('modal-rules'),
    modalLockedSummary: $('modal-escala-locked-summary'),
    modalLockedList: $('modal-escala-locked-list'),
    modalControls: $('modal-escala-controls'),
    btnModalSetup: $('btn-modal-escala-setup'),
    btnModalNewGame: $('btn-modal-escala-new-game')
  };

  /* ------------------------------------------------------------------------
     Estado Padrão & Persistência
     ------------------------------------------------------------------------ */
  function createDefaultEscalaState() {
    const palette = Hub.TEAM_COLOR_PALETTE;
    return {
      setup: {
        mode: 'solo', // 'solo' | 'teams'
        sourceMode: 'all', // 'all' | 'themes' | 'personalizado'
        selectedThemes: ['all'],
        targetScore: 20,
        soloCount: 3,
        soloPlayers: [
          { name: '' },
          { name: '' },
          { name: '' }
        ],
        teamCount: 2,
        teams: [
          { name: 'Equipa 1', color: palette[0] },
          { name: 'Equipa 2', color: palette[1] }
        ],
        teamPlayerCount: 4,
        teamPlayers: [
          { name: '', teamIndex: 0 },
          { name: '', teamIndex: 1 },
          { name: '', teamIndex: 0 },
          { name: '', teamIndex: 1 }
        ],
        distributionMode: 'auto'
      },
      scaleQueues: {},
      lastScaleKey: null,
      game: null,
      view: 'setup' // 'setup' | 'game' | 'victory'
    };
  }

  function loadEscalaState() {
    try {
      const raw = localStorage.getItem(ESCALA_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const def = createDefaultEscalaState();
      eState = {
        ...def,
        ...parsed,
        setup: { ...def.setup, ...(parsed.setup || {}) },
        scaleQueues: { ...(parsed.scaleQueues || {}) }
      };
      // Migração v4 -> v5 (source -> sourceMode + selectedThemes)
      if (!eState.setup.sourceMode) {
        if (eState.setup.source === 'personalizado') {
          eState.setup.sourceMode = 'personalizado';
          eState.setup.selectedThemes = [];
        } else if (eState.setup.source === 'imperdoavel' || eState.setup.source === 'comida') {
          eState.setup.sourceMode = 'themes';
          eState.setup.selectedThemes = [eState.setup.source];
        } else {
          eState.setup.sourceMode = 'all';
          eState.setup.selectedThemes = ['all'];
        }
      }
      if (eState.game && eState.game.rules && !eState.game.rules.sourceMode) {
        const legacy = eState.game.rules.source;
        eState.game.rules.sourceMode = legacy === 'personalizado' ? 'personalizado' : legacy === 'misto' || !legacy ? 'all' : 'themes';
        eState.game.rules.selectedThemes = legacy && legacy !== 'misto' && legacy !== 'personalizado' ? [legacy] : ['all'];
      }
      syncEscalaSetupArrays();
    } catch (err) {
      console.warn('Não foi possível restaurar o estado de Na Escala:', err);
      eState = createDefaultEscalaState();
    }
  }

  function saveEscalaState() {
    try {
      localStorage.setItem(ESCALA_STORAGE_KEY, JSON.stringify(eState));
    } catch (err) {
      console.warn('Falha ao guardar Na Escala:', err);
    }
    Hub.refreshHubBadges();
  }

  function isEscalaInProgress() {
    return Boolean(eState.game && eState.game.active && eState.game.phase !== 'victory');
  }

  /* ------------------------------------------------------------------------
     Carregamento dos Ficheiros JSON em /data/escala/ (Um Ficheiro por Tema)
     ------------------------------------------------------------------------ */
  function normalizeScaleFile(fileKey, rawData) {
    const items = [];
    if (Array.isArray(rawData)) {
      rawData.forEach((item) => {
        if (item && typeof item === 'object') {
          const tema = item.tema || fileKey;
          items.push({ ...item, tema, _key: `${fileKey}-${tema}-${item.id}` });
        }
      });
      return items;
    }

    if (rawData && typeof rawData === 'object') {
      Object.entries(rawData).forEach(([themeKey, list]) => {
        if (!Array.isArray(list)) return;
        list.forEach((item) => {
          if (item && typeof item === 'object') {
            const tema = item.tema || themeKey;
            items.push({ ...item, tema, _key: `${fileKey}-${tema}-${item.id}` });
          }
        });
      });
    }
    return items;
  }

  async function loadScaleDecks() {
    const entries = await Promise.all(
      Object.entries(SCALE_FILES).map(async ([key, path]) => {
        const res = await fetch(path, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status} em ${path}`);
        const raw = await res.json();
        const normalized = normalizeScaleFile(key, raw);
        if (normalized.length === 0) {
          throw new Error(`Ficheiro de escalas vazio: ${path}`);
        }
        return normalized;
      })
    );

    allScales = entries.flat();
    const themeSet = new Set();
    allScales.forEach((s) => {
      if (s.tema) themeSet.add(s.tema);
    });
    availableEscalaThemes = Array.from(themeSet);
    decksLoaded = true;
    saveEscalaState();
    renderEscalaThemePicker(isEscalaInProgress());
  }

  function getPoolForRules(sourceMode, selectedThemes) {
    if (sourceMode === 'themes' && Array.isArray(selectedThemes) && selectedThemes.length > 0 && !selectedThemes.includes('all')) {
      const allowed = new Set(selectedThemes);
      const filtered = allScales.filter((s) => allowed.has(s.tema));
      if (filtered.length > 0) return filtered;
    }
    return allScales;
  }

  function drawScale(sourceMode, selectedThemes) {
    const pool = getPoolForRules(sourceMode, selectedThemes);
    if (!pool.length) {
      return { esquerda: 'Imperdoável', direita: 'Perdoável', tema: 'imperdoavel', _key: 'fallback' };
    }

    const queueKey = sourceMode === 'themes' && Array.isArray(selectedThemes)
      ? `themes:${[...selectedThemes].sort().join(',')}`
      : 'all';

    const validKeys = new Set(pool.map((i) => i._key));
    let queue = Array.isArray(eState.scaleQueues[queueKey])
      ? eState.scaleQueues[queueKey].filter((k) => validKeys.has(k))
      : [];

    let reshuffled = false;
    if (queue.length === 0) {
      queue = Hub.shuffleArray(pool.map((i) => i._key));
      if (queue.length > 1 && queue[0] === eState.lastScaleKey) {
        queue.push(queue.shift());
      }
      reshuffled = eState.lastScaleKey !== null;
    }

    const nextKey = queue.shift();
    eState.scaleQueues[queueKey] = queue;
    eState.lastScaleKey = nextKey;
    saveEscalaState();

    if (reshuffled) {
      Hub.showToast('🔀 Baralho de escalas baralhado novamente!', 'warn');
    }

    return pool.find((i) => i._key === nextKey) || pool[0];
  }

  /* ------------------------------------------------------------------------
     Pontuação por Proximidade (0..20)
     ------------------------------------------------------------------------ */
  function calculatePoints(guess, secret) {
    const diff = Math.abs(Number(guess) - Number(secret));
    if (diff === 0) return 4;
    if (diff === 1) return 2;
    if (diff === 2) return 1;
    return 0;
  }

  function getInitials(name, fallback) {
    const clean = (name || '').trim();
    if (!clean) return fallback;
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  /* ------------------------------------------------------------------------
     Mostrador Semicircular SVG (0 a 20) — Estilo Wavelength
     ------------------------------------------------------------------------ */
  function valueToTheta(v) {
    return Math.PI * (1 - v / 20);
  }

  function valueToNeedleDeg(v) {
    return (v / 20) * 180 - 90;
  }

  function buildAnnularSectorPath(vStart, vEnd, rOut, rIn, cx = 180, cy = 185) {
    const a = Hub.clamp(vStart, 0, 20);
    const b = Hub.clamp(vEnd, 0, 20);
    if (b <= a) return '';
    const t1 = valueToTheta(a);
    const t2 = valueToTheta(b);

    const x1Out = cx + rOut * Math.cos(t1);
    const y1Out = cy - rOut * Math.sin(t1);
    const x2Out = cx + rOut * Math.cos(t2);
    const y2Out = cy - rOut * Math.sin(t2);

    const x2In = cx + rIn * Math.cos(t2);
    const y2In = cy - rIn * Math.sin(t2);
    const x1In = cx + rIn * Math.cos(t1);
    const y1In = cy - rIn * Math.sin(t1);

    return [
      `M ${x1Out.toFixed(2)} ${y1Out.toFixed(2)}`,
      `A ${rOut} ${rOut} 0 0 1 ${x2Out.toFixed(2)} ${y2Out.toFixed(2)}`,
      `L ${x2In.toFixed(2)} ${y2In.toFixed(2)}`,
      `A ${rIn} ${rIn} 0 0 0 ${x1In.toFixed(2)} ${y1In.toFixed(2)}`,
      'Z'
    ].join(' ');
  }

  function renderWavelengthDial(container, opts) {
    const {
      scale,
      pointerValue = 10,
      secretValue = null, // número 0..20 se deve mostrar zonas 4/2/1
      interactive = false,
      guesses = [], // [{ value, label, color, initials }]
      onChange = null
    } = opts;

    const cx = 180;
    const cy = 185;
    const rOut = 148;
    const rIn = 92;

    // Zonas de pontuação (4 / 2 / 1) quando secretValue é conhecido
    let zonesSvg = '';
    if (typeof secretValue === 'number') {
      const p1 = buildAnnularSectorPath(secretValue - 2.5, secretValue + 2.5, rOut, rIn, cx, cy);
      const p2 = buildAnnularSectorPath(secretValue - 1.5, secretValue + 1.5, rOut, rIn, cx, cy);
      const p4 = buildAnnularSectorPath(secretValue - 0.5, secretValue + 0.5, rOut, rIn, cx, cy);

      const zoneLabel = (val, text, cls) => {
        if (val < 0.2 || val > 19.8) return '';
        const th = valueToTheta(val);
        const rLbl = (rOut + rIn) / 2;
        const lx = cx + rLbl * Math.cos(th);
        const ly = cy - rLbl * Math.sin(th);
        return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" class="dial-zone-label ${cls}">${text}</text>`;
      };

      zonesSvg = `
        ${p1 ? `<path d="${p1}" class="dial-zone-1" />` : ''}
        ${p2 ? `<path d="${p2}" class="dial-zone-2" />` : ''}
        ${p4 ? `<path d="${p4}" class="dial-zone-4" />` : ''}
        ${zoneLabel(secretValue - 2, '1', 'is-z1')}
        ${zoneLabel(secretValue + 2, '1', 'is-z1')}
        ${zoneLabel(secretValue - 1, '2', 'is-z2')}
        ${zoneLabel(secretValue + 1, '2', 'is-z2')}
        ${zoneLabel(secretValue, '4', 'is-z4')}
      `;
    }

    // Marcações de 0 a 20
    let ticksSvg = '';
    for (let v = 0; v <= 20; v++) {
      const th = valueToTheta(v);
      const isMajor = v % 5 === 0;
      const rTickIn = isMajor ? rOut - 12 : rOut - 7;
      const rTickOut = rOut + (isMajor ? 5 : 1.5);
      const x1 = cx + rTickIn * Math.cos(th);
      const y1 = cy - rTickIn * Math.sin(th);
      const x2 = cx + rTickOut * Math.cos(th);
      const y2 = cy - rTickOut * Math.sin(th);
      ticksSvg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${isMajor ? 'dial-tick-major' : 'dial-tick'}" />`;

      if (isMajor) {
        const rTxt = rOut + 19;
        const tx = cx + rTxt * Math.cos(th);
        const ty = cy - rTxt * Math.sin(th) + 4;
        ticksSvg += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" class="dial-label-num">${v}</text>`;
      }
    }

    // Marcadores de palpites na revelação (com escalonamento radial para palpites iguais)
    let pinsSvg = '';
    if (Array.isArray(guesses) && guesses.length > 0) {
      const countByVal = {};
      guesses.forEach((g) => {
        const slot = countByVal[g.value] || 0;
        countByVal[g.value] = slot + 1;
        const th = valueToTheta(g.value);
        const rPin = 128 - slot * 22;
        const px = cx + rPin * Math.cos(th);
        const py = cy - rPin * Math.sin(th);
        pinsSvg += `
          <g class="dial-guess-pin-group">
            <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="11.5" fill="${g.color}" class="dial-guess-pin" />
            <text x="${px.toFixed(1)}" y="${py.toFixed(1)}" class="dial-guess-pin-text">${Hub.escapeHtml(g.initials)}</text>
          </g>
        `;
      });
    }

    const showSecretNeedle = typeof secretValue === 'number' && !interactive;
    const needleVal = showSecretNeedle ? secretValue : pointerValue;
    const initialDeg = valueToNeedleDeg(needleVal);

    container.innerHTML = `
      <svg class="wavelength-svg ${interactive ? 'is-interactive' : ''}" viewBox="0 0 360 222" role="img" aria-label="Mostrador de 0 a 20">
        <!-- Base física semicircular com aro exterior -->
        <path d="M ${cx - (rOut + 6)} ${cy} A ${rOut + 6} ${rOut + 6} 0 0 1 ${cx + (rOut + 6)} ${cy} Z" class="dial-bezel-arc" />
        <path d="M ${cx - rOut} ${cy} A ${rOut} ${rOut} 0 0 1 ${cx + rOut} ${cy} Z" class="dial-bg-arc" />
        <!-- Pista do arco tátil -->
        <path d="M ${cx - 120} ${cy} A 120 120 0 0 1 ${cx + 120} ${cy}" class="dial-track-arc" />
        <path d="M ${cx - rIn} ${cy} A ${rIn} ${rIn} 0 0 1 ${cx + rIn} ${cy}" class="dial-inner-ring" />
        <!-- Zonas de pontuação (4 / 2 / 1) -->
        ${zonesSvg}
        <!-- Graduações 0..20 -->
        ${ticksSvg}
        <!-- Ponteiro / Agulha tátil -->
        <g class="dial-needle-group" style="transform: rotate(${initialDeg}deg);">
          <line x1="${cx}" y1="${cy + 10}" x2="${cx}" y2="${cy - 134}" class="${showSecretNeedle ? 'dial-needle-secret' : 'dial-needle-line'}" />
          <polygon points="${cx},${cy - 146} ${cx - 7},${cy - 128} ${cx + 7},${cy - 128}" class="${showSecretNeedle ? 'dial-needle-tip-secret' : 'dial-needle-tip'}" />
        </g>
        <!-- Marcadores de palpites -->
        ${pinsSvg}
        <!-- Pivô central do mostrador -->
        <circle cx="${cx}" cy="${cy}" r="26" class="dial-hub-outer" />
        <circle cx="${cx}" cy="${cy}" r="21" class="dial-hub-circle" />
        <text x="${cx}" y="${cy}" class="dial-hub-value">${needleVal}</text>
      </svg>
      <div class="dial-base-labels">
        <span class="dial-base-left"><span class="dial-end-num">0</span>${Hub.escapeHtml(scale.esquerda)}</span>
        <span class="dial-base-right">${Hub.escapeHtml(scale.direita)}<span class="dial-end-num">20</span></span>
      </div>
    `;

    if (interactive && typeof onChange === 'function') {
      const svg = container.querySelector('.wavelength-svg');
      const needleGroup = container.querySelector('.dial-needle-group');
      const hubText = container.querySelector('.dial-hub-value');
      let dragging = false;

      const computeValueFromPointer = (clientX, clientY) => {
        const rect = svg.getBoundingClientRect();
        const svgX = ((clientX - rect.left) / rect.width) * 360;
        const svgY = ((clientY - rect.top) / rect.height) * 218;
        const dx = svgX - cx;
        const dy = Math.max(0, cy - svgY);
        const angle = Math.atan2(dy, dx);
        return Hub.clamp(Math.round((1 - angle / Math.PI) * 20), 0, 20);
      };

      const applyDialVal = (val) => {
        needleGroup.style.transform = `rotate(${valueToNeedleDeg(val)}deg)`;
        hubText.textContent = String(val);
        onChange(val);
      };

      svg.addEventListener('pointerdown', (e) => {
        Hub.markUserInteraction();
        dragging = true;
        needleGroup.classList.add('is-dragging');
        try {
          svg.setPointerCapture(e.pointerId);
        } catch {
          // Ignorar
        }
        applyDialVal(computeValueFromPointer(e.clientX, e.clientY));
      });

      svg.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        applyDialVal(computeValueFromPointer(e.clientX, e.clientY));
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        needleGroup.classList.remove('is-dragging');
        try {
          svg.releasePointerCapture(e.pointerId);
        } catch {
          // Ignorar
        }
      };

      svg.addEventListener('pointerup', endDrag);
      svg.addEventListener('pointercancel', endDrag);
    }
  }

  function updateInteractiveDialVisual(val) {
    currentVoteValue = Hub.clamp(Number(val) || 0, 0, 20);
    dom.dialCurrentValue.textContent = String(currentVoteValue);
    dom.voteSlider.value = String(currentVoteValue);
    dom.btnSubmitVote.textContent = `✓ Confirmar Palpite (${currentVoteValue})`;
    dom.btnDialMinus.disabled = currentVoteValue <= 0;
    dom.btnDialPlus.disabled = currentVoteValue >= 20;

    const needleGroup = dom.voteDialMount.querySelector('.dial-needle-group');
    const hubText = dom.voteDialMount.querySelector('.dial-hub-value');
    if (needleGroup) needleGroup.style.transform = `rotate(${valueToNeedleDeg(currentVoteValue)}deg)`;
    if (hubText) hubText.textContent = String(currentVoteValue);
  }

  /* ------------------------------------------------------------------------
     Ecrã de Configuração Pré-Jogo (Bloqueado Após Iniciar)
     ------------------------------------------------------------------------ */
  function syncEscalaSetupArrays() {
    const s = eState.setup;
    const palette = Hub.TEAM_COLOR_PALETTE;

    s.soloCount = Hub.clamp(Number(s.soloCount) || 3, 2, 16);
    while (s.soloPlayers.length < s.soloCount) {
      s.soloPlayers.push({ name: '' });
    }
    if (s.soloPlayers.length > s.soloCount) s.soloPlayers.length = s.soloCount;

    s.teamCount = Hub.clamp(Number(s.teamCount) || 2, 2, 6);
    while (s.teams.length < s.teamCount) {
      const idx = s.teams.length;
      s.teams.push({ name: `Equipa ${idx + 1}`, color: palette[idx % palette.length] });
    }
    if (s.teams.length > s.teamCount) s.teams.length = s.teamCount;

    const minTeamPlayers = s.teamCount * 2;
    s.teamPlayerCount = Hub.clamp(Number(s.teamPlayerCount) || minTeamPlayers, minTeamPlayers, 30);
    while (s.teamPlayers.length < s.teamPlayerCount) {
      const idx = s.teamPlayers.length;
      s.teamPlayers.push({ name: '', teamIndex: idx % s.teamCount });
    }
    if (s.teamPlayers.length > s.teamPlayerCount) s.teamPlayers.length = s.teamPlayerCount;

    s.teamPlayers.forEach((p, idx) => {
      if (s.distributionMode === 'auto') {
        p.teamIndex = idx % s.teamCount;
      } else {
        p.teamIndex = Hub.clamp(Number(p.teamIndex) || 0, 0, s.teamCount - 1);
      }
    });

    s.targetScore = Hub.clamp(Number(s.targetScore) || 20, 4, 200);
  }

  function renderEscalaSetup() {
    syncEscalaSetupArrays();
    const s = eState.setup;
    const locked = isEscalaInProgress();
    const displayed = locked ? eState.game.rules : s;

    // Banner de retomar partida
    if (locked) {
      const modeLbl = eState.game.rules.mode === 'solo' ? 'Solo' : 'Equipas';
      dom.resumeSubtitle.textContent = `Ronda ${eState.game.roundNumber} • Modo ${modeLbl} • Alvo: ${eState.game.rules.targetScore} pts`;
      dom.resumeBanner.classList.remove('hidden');
    } else {
      dom.resumeBanner.classList.add('hidden');
    }

    // Bloqueio de opções após iniciar
    dom.setupRulesCard.classList.toggle('is-rules-locked', locked);
    dom.lockBanner.classList.toggle('hidden', !locked);

    dom.btnModeSolo.classList.toggle('active', displayed.mode === 'solo');
    dom.btnModeTeams.classList.toggle('active', displayed.mode === 'teams');
    dom.btnModeSolo.disabled = locked;
    dom.btnModeTeams.disabled = locked;

    renderEscalaThemePicker(locked);

    dom.targetPresets.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('active', Number(btn.dataset.target) === Number(displayed.targetScore));
    });
    dom.inputTarget.disabled = locked;
    dom.inputTarget.value = String(displayed.targetScore);

    // Secção Solo vs Equipas
    const showSolo = displayed.mode === 'solo';
    dom.soloCard.classList.toggle('hidden', !showSolo);
    dom.teamsCard.classList.toggle('hidden', showSolo);
    dom.soloCard.classList.toggle('is-rules-locked', locked);
    dom.teamsCard.classList.toggle('is-rules-locked', locked);

    if (showSolo) {
      renderSoloPlayersSetup(locked);
    } else {
      renderTeamPlayersSetup(locked);
    }

    dom.validationError.classList.add('hidden');
  }

  function renderEscalaThemePicker(locked) {
    if (!dom.themeChips || !dom.btnThemesAll || !dom.btnThemeCustom) return;
    const cfg = locked && eState.game ? eState.game.rules : eState.setup;
    const mode = cfg.sourceMode || 'all';
    const selected = Array.isArray(cfg.selectedThemes) ? cfg.selectedThemes : ['all'];

    dom.btnThemesAll.disabled = locked;
    dom.btnThemesAll.classList.toggle('active', mode === 'all');
    dom.btnThemesAll.classList.toggle('is-selected', mode === 'all');

    dom.btnThemeCustom.disabled = locked;
    dom.btnThemeCustom.classList.toggle('active', mode === 'personalizado');
    dom.btnThemeCustom.classList.toggle('is-selected', mode === 'personalizado');

    dom.themeChips.innerHTML = '';
    availableEscalaThemes.forEach((themeKey) => {
      const meta = Hub.formatThemeMeta(themeKey);
      const isPicked = mode === 'themes' && selected.includes(themeKey);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn theme-chip ${isPicked ? 'active is-selected' : ''}`;
      btn.dataset.escalaTheme = themeKey;
      btn.disabled = locked;
      btn.textContent = `${meta.icon} ${meta.label}`;
      btn.addEventListener('click', () => {
        if (isEscalaInProgress()) return;
        let current = eState.setup.sourceMode === 'themes' && Array.isArray(eState.setup.selectedThemes)
          ? [...eState.setup.selectedThemes]
          : [];
        if (current.includes(themeKey)) {
          current = current.filter((t) => t !== themeKey);
        } else {
          current.push(themeKey);
        }
        if (current.length === 0 || current.length >= availableEscalaThemes.length) {
          eState.setup.sourceMode = 'all';
          eState.setup.selectedThemes = ['all'];
        } else {
          eState.setup.sourceMode = 'themes';
          eState.setup.selectedThemes = current;
        }
        saveEscalaState();
        renderEscalaThemePicker(false);
      });
      dom.themeChips.appendChild(btn);
    });

    if (mode === 'personalizado') {
      dom.themesSummary.textContent = 'Modo Personalizado: escreves a escala (Esquerda vs. Direita) antes de cada ronda.';
    } else if (decksLoaded) {
      const count = getPoolForRules(mode, selected).length;
      dom.themesSummary.textContent = mode === 'all'
        ? `Todos os temas ativos (${count} escalas disponíveis).`
        : `${selected.length} ${selected.length === 1 ? 'tema selecionado' : 'temas selecionados'} (${count} escalas disponíveis).`;
    }
  }

  function renderSoloPlayersSetup(locked) {
    const s = eState.setup;
    dom.soloCount.textContent = String(s.soloCount);
    dom.btnSoloMinus.disabled = locked || s.soloCount <= 2;
    dom.btnSoloPlus.disabled = locked || s.soloCount >= 16;

    dom.soloPlayersList.innerHTML = '';
    s.soloPlayers.forEach((player, idx) => {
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
      input.setAttribute('aria-label', `Nome do Jogador Solo ${idx + 1}`);
      input.addEventListener('input', (e) => {
        player.name = e.target.value;
        saveEscalaState();
      });

      const nickSelect = Hub.createNicknameSelect(player.nicknameId || '', {
        disabled: locked,
        onChange: (nickId) => {
          player.nicknameId = nickId;
          saveEscalaState();
        },
        onRefresh: () => renderSoloPlayersSetup(locked)
      });

      const orderBtns = document.createElement('div');
      orderBtns.className = 'order-btns';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'order-btn';
      upBtn.textContent = '↑';
      upBtn.title = 'Subir na ordem';
      upBtn.disabled = locked || idx === 0;
      upBtn.addEventListener('click', () => {
        if (locked || idx === 0) return;
        [s.soloPlayers[idx - 1], s.soloPlayers[idx]] = [s.soloPlayers[idx], s.soloPlayers[idx - 1]];
        saveEscalaState();
        renderSoloPlayersSetup(false);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'order-btn';
      downBtn.textContent = '↓';
      downBtn.title = 'Descer na ordem';
      downBtn.disabled = locked || idx === s.soloPlayers.length - 1;
      downBtn.addEventListener('click', () => {
        if (locked || idx >= s.soloPlayers.length - 1) return;
        [s.soloPlayers[idx + 1], s.soloPlayers[idx]] = [s.soloPlayers[idx], s.soloPlayers[idx + 1]];
        saveEscalaState();
        renderSoloPlayersSetup(false);
      });

      orderBtns.appendChild(upBtn);
      orderBtns.appendChild(downBtn);
      row.appendChild(num);
      row.appendChild(input);
      row.appendChild(nickSelect);
      row.appendChild(orderBtns);
      dom.soloPlayersList.appendChild(row);
    });
  }

  function renderTeamPlayersSetup(locked) {
    const s = eState.setup;
    const palette = Hub.TEAM_COLOR_PALETTE;

    dom.teamsCount.textContent = String(s.teamCount);
    dom.btnTeamsMinus.disabled = locked || s.teamCount <= 2;
    dom.btnTeamsPlus.disabled = locked || s.teamCount >= 6;

    dom.teamsList.innerHTML = '';
    s.teams.forEach((team, idx) => {
      const row = document.createElement('div');
      row.className = 'team-config-row';

      const colorBtn = document.createElement('button');
      colorBtn.type = 'button';
      colorBtn.className = 'color-swatch-btn';
      colorBtn.style.backgroundColor = team.color;
      colorBtn.disabled = locked;
      colorBtn.addEventListener('click', () => {
        if (locked) return;
        const pos = palette.indexOf(team.color);
        team.color = palette[(pos + 1) % palette.length];
        saveEscalaState();
        renderTeamPlayersSetup(false);
      });

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 24;
      input.disabled = locked;
      input.placeholder = `Equipa ${idx + 1}`;
      input.value = team.name;
      input.setAttribute('aria-label', `Nome da Equipa Na Escala ${idx + 1}`);
      input.addEventListener('input', (e) => {
        team.name = e.target.value;
        saveEscalaState();
        renderEscalaTeamBalance();
      });

      row.appendChild(colorBtn);
      row.appendChild(input);
      dom.teamsList.appendChild(row);
    });

    dom.tPlayersCount.textContent = String(s.teamPlayerCount);
    dom.btnTPlayersMinus.disabled = locked || s.teamPlayerCount <= s.teamCount * 2;
    dom.btnTPlayersPlus.disabled = locked || s.teamPlayerCount >= 30;

    dom.btnDistAuto.classList.toggle('active', s.distributionMode === 'auto');
    dom.btnDistManual.classList.toggle('active', s.distributionMode === 'manual');
    dom.btnDistAuto.disabled = locked;
    dom.btnDistManual.disabled = locked;
    dom.btnShuffle.disabled = locked;

    renderEscalaTeamBalance();

    dom.teamPlayersList.innerHTML = '';
    s.teamPlayers.forEach((player, idx) => {
      const row = document.createElement('div');
      row.className = 'player-config-row has-nickname-select';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 24;
      input.disabled = locked;
      input.placeholder = `Jogador ${idx + 1}`;
      input.value = player.name;
      input.setAttribute('aria-label', `Nome do Jogador de Equipa ${idx + 1}`);
      input.addEventListener('input', (e) => {
        player.name = e.target.value;
        saveEscalaState();
      });
      row.appendChild(input);

      const nickSelect = Hub.createNicknameSelect(player.nicknameId || '', {
        disabled: locked,
        onChange: (nickId) => {
          player.nicknameId = nickId;
          saveEscalaState();
        },
        onRefresh: () => renderTeamPlayersSetup(locked)
      });
      row.appendChild(nickSelect);

      if (s.distributionMode === 'auto') {
        const team = s.teams[player.teamIndex] || s.teams[0];
        const pill = document.createElement('span');
        pill.className = 'player-team-pill';
        pill.innerHTML = `<span class="balance-dot" style="background:${team.color}"></span><span>${Hub.escapeHtml(team.name.trim() || `Equipa ${player.teamIndex + 1}`)}</span>`;
        row.appendChild(pill);
      } else {
        const select = document.createElement('select');
        select.className = 'select-input player-team-select';
        select.disabled = locked;
        s.teams.forEach((t, tIdx) => {
          const opt = document.createElement('option');
          opt.value = String(tIdx);
          opt.textContent = t.name.trim() || `Equipa ${tIdx + 1}`;
          if (player.teamIndex === tIdx) opt.selected = true;
          select.appendChild(opt);
        });
        select.addEventListener('change', (e) => {
          player.teamIndex = Number(e.target.value);
          saveEscalaState();
          renderEscalaTeamBalance();
        });
        row.appendChild(select);
      }

      dom.teamPlayersList.appendChild(row);
    });
  }

  function renderEscalaTeamBalance() {
    const s = eState.setup;
    const counts = new Array(s.teamCount).fill(0);
    s.teamPlayers.forEach((p) => {
      if (counts[p.teamIndex] !== undefined) counts[p.teamIndex]++;
    });
    dom.teamBalance.innerHTML = '';
    s.teams.forEach((team, idx) => {
      const c = counts[idx];
      const chip = document.createElement('span');
      chip.className = `balance-chip ${c < 2 ? 'empty-warn' : ''}`;
      chip.innerHTML = `<span class="balance-dot" style="background:${team.color}"></span>${Hub.escapeHtml(team.name.trim() || `Equipa ${idx + 1}`)}: <strong>${c}</strong>`;
      dom.teamBalance.appendChild(chip);
    });
  }

  /* ------------------------------------------------------------------------
     Início de Partida & Preparação de Ronda
     ------------------------------------------------------------------------ */
  function startEscalaGame() {
    const s = eState.setup;
    const sourceMode = s.sourceMode || 'all';
    if (sourceMode !== 'personalizado' && !decksLoaded) {
      Hub.showToast('A carregar os baralhos de escalas...', 'warn');
      return;
    }

    const palette = Hub.TEAM_COLOR_PALETTE;
    const rules = {
      mode: s.mode,
      sourceMode,
      selectedThemes: sourceMode === 'themes' && Array.isArray(s.selectedThemes) && s.selectedThemes.length > 0
        ? [...s.selectedThemes]
        : ['all'],
      targetScore: Hub.clamp(Number(dom.inputTarget.value) || s.targetScore || 20, 4, 200)
    };
    s.targetScore = rules.targetScore;

    let players = [];
    let teams = [];

    if (rules.mode === 'solo') {
      players = s.soloPlayers.map((p, idx) => {
        const nick = Hub.getNicknameById ? Hub.getNicknameById(p.nicknameId) : null;
        return {
          id: `p-${idx + 1}`,
          name: p.name.trim() || (nick ? nick.name : `Jogador ${idx + 1}`),
          nicknameId: nick ? nick.id : '',
          color: palette[idx % palette.length],
          score: 0
        };
      });
    } else {
      teams = s.teams.map((t, tIdx) => {
        const memberProfiles = s.teamPlayers
          .map((p, pIdx) => ({ ...p, fallbackNum: pIdx + 1 }))
          .filter((p) => p.teamIndex === tIdx)
          .map((p) => {
            const nick = Hub.getNicknameById ? Hub.getNicknameById(p.nicknameId) : null;
            return {
              name: p.name.trim() || (nick ? nick.name : `Jogador ${p.fallbackNum}`),
              nicknameId: nick ? nick.id : ''
            };
          });

        return {
          id: `t-${tIdx + 1}`,
          name: t.name.trim() || `Equipa ${tIdx + 1}`,
          color: t.color,
          players: memberProfiles.map((m) => m.name),
          playerProfiles: memberProfiles,
          nextNarratorIndex: 0,
          score: 0
        };
      });

      const smallTeam = teams.find((t) => t.players.length < 2);
      if (smallTeam) {
        dom.validationError.textContent = `A equipa «${smallTeam.name}» precisa de pelo menos 2 jogadores (1 narrador + colegas a votar).`;
        dom.validationError.classList.remove('hidden');
        dom.validationError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }

    dom.validationError.classList.add('hidden');

    eState.game = {
      active: true,
      rules,
      roundNumber: 1,
      players,
      teams,
      narratorIndex: 0, // Solo: índice do jogador narrador
      activeTeamIndex: 0, // Equipas: índice da equipa ativa
      phase: 'narrator_pass', // 'custom_scale' | 'narrator_pass' | 'narrator_secret' | 'voter_pass' | 'vote' | 'reveal' | 'victory'
      currentScale: null,
      secretNumber: null,
      voterQueue: [],
      voterCursor: 0,
      roundGuesses: [],
      roundResults: []
    };

    prepareNewRound();
    switchEscalaScreen('game');
    Hub.showToast('🎯 Partida de Na Escala iniciada!', 'success');
  }

  function prepareNewRound() {
    const g = eState.game;
    if (!g) return;

    g.secretNumber = null;
    g.roundGuesses = [];
    g.roundResults = [];
    g.voterCursor = 0;

    if (g.rules.mode === 'solo') {
      // Todos os restantes jogadores votam pela mesma ordem definida
      const q = [];
      for (let step = 1; step < g.players.length; step++) {
        q.push((g.narratorIndex + step) % g.players.length);
      }
      g.voterQueue = q;
    } else {
      g.voterQueue = [g.activeTeamIndex];
    }

    if (g.rules.sourceMode === 'personalizado') {
      g.currentScale = null;
      g.phase = 'custom_scale';
      dom.inputCustomLeft.value = '';
      dom.inputCustomRight.value = '';
      dom.customError.classList.add('hidden');
    } else {
      g.currentScale = drawScale(g.rules.sourceMode, g.rules.selectedThemes);
      g.phase = 'narrator_pass';
    }

    saveEscalaState();
    renderEscalaGame();
  }

  function startEscalaSameConfigNewGame() {
    if (!eState.game) {
      startEscalaGame();
      return;
    }
    Hub.stopConfetti();
    const g = eState.game;
    g.active = true;
    g.roundNumber = 1;
    g.narratorIndex = 0;
    g.activeTeamIndex = 0;
    g.players.forEach((p) => { p.score = 0; });
    g.teams.forEach((t) => {
      t.score = 0;
      t.nextNarratorIndex = 0;
    });
    prepareNewRound();
    switchEscalaScreen('game');
    Hub.showToast('🔄 Nova partida de Na Escala iniciada!', 'success');
  }

  function discardEscalaGameToSetup() {
    Hub.stopConfetti();
    eState.game = null;
    eState.view = 'setup';
    saveEscalaState();
    switchEscalaScreen('setup');
    renderEscalaSetup();
    Hub.showToast('Partida descartada. Opções desbloqueadas!', 'info');
  }

  /* ------------------------------------------------------------------------
     Navegação Interna de Na Escala
     ------------------------------------------------------------------------ */
  function switchEscalaScreen(viewName) {
    eState.view = viewName;
    Hub.hideAllScreens();
    dom.screenSetup.classList.toggle('hidden', viewName !== 'setup');
    dom.screenGame.classList.toggle('hidden', viewName !== 'game');
    dom.screenVictory.classList.toggle('hidden', viewName !== 'victory');
    if (viewName !== 'victory') Hub.stopConfetti();
    saveEscalaState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Renderização do Jogo Na Escala (0–20)
     ------------------------------------------------------------------------ */
  function getCurrentNarratorInfo() {
    const g = eState.game;
    if (g.rules.mode === 'solo') {
      const p = g.players[g.narratorIndex % g.players.length];
      return { name: p.name, teamName: null, color: p.color, guessingTeammates: [] };
    }
    const team = g.teams[g.activeTeamIndex % g.teams.length];
    const narratorIdx = team.nextNarratorIndex % team.players.length;
    const narratorName = team.players[narratorIdx];
    const guessingTeammates = team.players.filter((_, i) => i !== narratorIdx);
    return {
      name: narratorName,
      teamName: team.name,
      color: team.color,
      guessingTeammates
    };
  }

  function renderEscalaScoreboard() {
    const g = eState.game;
    dom.roundBadge.textContent = `Ronda ${g.roundNumber}`;
    dom.targetBadge.textContent = `🎯 Alvo: ${g.rules.targetScore} pts`;
    dom.scoreboard.innerHTML = '';

    const entries = g.rules.mode === 'solo'
      ? g.players.map((p, i) => ({ name: p.name, color: p.color, score: p.score, active: i === g.narratorIndex }))
      : g.teams.map((t, i) => ({ name: t.name, color: t.color, score: t.score, active: i === g.activeTeamIndex }));

    entries.forEach((item) => {
      const chip = document.createElement('div');
      chip.className = `escala-score-chip ${item.active ? 'is-active' : ''}`;
      chip.innerHTML = `
        <span class="escala-score-chip-name">
          <span class="balance-dot" style="background:${item.color}"></span>
          <span>${Hub.escapeHtml(item.name)}</span>
        </span>
        <span class="escala-score-pts">${item.score} pts</span>
      `;
      dom.scoreboard.appendChild(chip);
    });
  }

  function renderEscalaGame() {
    const g = eState.game;
    if (!g) {
      switchEscalaScreen('setup');
      renderEscalaSetup();
      return;
    }

    if (g.phase === 'victory') {
      switchEscalaScreen('victory');
      renderEscalaVictory();
      return;
    }

    renderEscalaScoreboard();

    // Banner da escala da ronda
    if (g.currentScale) {
      dom.bannerLeft.textContent = g.currentScale.esquerda;
      dom.bannerRight.textContent = g.currentScale.direita;
      if (g.currentScale.tema && g.currentScale.tema !== 'custom') {
        const meta = Hub.formatThemeMeta(g.currentScale.tema);
        dom.scaleBannerEyebrow.textContent = `Escala desta ronda · ${meta.icon} ${meta.label}`;
      } else if (g.currentScale.tema === 'custom') {
        dom.scaleBannerEyebrow.textContent = 'Escala personalizada';
      } else {
        dom.scaleBannerEyebrow.textContent = 'Escala desta ronda';
      }
      dom.activeScaleBanner.classList.remove('hidden');
    } else {
      dom.activeScaleBanner.classList.add('hidden');
    }

    // Esconde todas as fases antes de mostrar a ativa
    [
      dom.phaseCustom,
      dom.phaseNarratorPass,
      dom.phaseNarratorSecret,
      dom.phaseVoterPass,
      dom.phaseVote,
      dom.phaseReveal
    ].forEach((el) => el.classList.add('hidden'));

    const narrator = getCurrentNarratorInfo();

    if (g.phase === 'custom_scale') {
      dom.phaseCustom.classList.remove('hidden');
      return;
    }

    if (g.phase === 'narrator_pass') {
      dom.phaseNarratorPass.classList.remove('hidden');
      dom.narratorPassName.textContent = narrator.name;
      dom.narratorPassInline.textContent = narrator.name;
      if (narrator.teamName) {
        dom.narratorTeamPill.textContent = `👥 ${narrator.teamName}`;
        dom.narratorTeamPill.classList.remove('hidden');
      } else {
        dom.narratorTeamPill.classList.add('hidden');
      }
      return;
    }

    if (g.phase === 'narrator_secret') {
      dom.phaseNarratorSecret.classList.remove('hidden');
      dom.secretNarratorName.textContent = narrator.name.toUpperCase();
      dom.secretNumberValue.textContent = String(g.secretNumber);
      renderWavelengthDial(dom.secretDialMount, {
        scale: g.currentScale,
        pointerValue: g.secretNumber,
        secretValue: g.secretNumber,
        interactive: false
      });
      return;
    }

    if (g.phase === 'voter_pass') {
      dom.phaseVoterPass.classList.remove('hidden');
      const voterIdx = g.voterQueue[g.voterCursor];
      const voter = g.players[voterIdx];
      dom.voterProgress.textContent = `Palpite ${g.voterCursor + 1} de ${g.voterQueue.length}`;
      dom.clueReminder.innerHTML = `🗣️ <strong>${Hub.escapeHtml(narrator.name)}</strong> diz agora a pista em voz alta!`;
      dom.voterPassName.textContent = voter.name;
      return;
    }

    if (g.phase === 'vote') {
      dom.phaseVote.classList.remove('hidden');
      currentVoteValue = 10;

      if (g.rules.mode === 'solo') {
        const voterIdx = g.voterQueue[g.voterCursor];
        const voter = g.players[voterIdx];
        dom.voteActorBadge.textContent = `Palpite de ${voter.name}`;
        dom.voteHeading.textContent = `Onde achas que está a pista de ${narrator.name}?`;
        dom.voteSubtitle.textContent = 'Arrasta o ponteiro no mostrador, usa o slider ou os botões − / +.';
      } else {
        const team = g.teams[g.activeTeamIndex];
        dom.voteActorBadge.textContent = `👥 Palpite da equipa ${team.name}`;
        dom.voteHeading.textContent = `${narrator.name} dá a pista — equipa vota em conjunto!`;
        dom.voteSubtitle.textContent = `Votam: ${narrator.guessingTeammates.join(', ')} (${narrator.name} não vota; as outras equipas aguardam).`;
      }

      renderWavelengthDial(dom.voteDialMount, {
        scale: g.currentScale,
        pointerValue: currentVoteValue,
        secretValue: null,
        interactive: true,
        onChange: (val) => {
          currentVoteValue = val;
          dom.dialCurrentValue.textContent = String(val);
          dom.voteSlider.value = String(val);
          dom.btnSubmitVote.textContent = `✓ Confirmar Palpite (${val})`;
          dom.btnDialMinus.disabled = val <= 0;
          dom.btnDialPlus.disabled = val >= 20;
        }
      });
      updateInteractiveDialVisual(currentVoteValue);
      return;
    }

    if (g.phase === 'reveal') {
      dom.phaseReveal.classList.remove('hidden');
      dom.revealSecretNum.textContent = String(g.secretNumber);

      const pins = g.roundResults.map((r, i) => ({
        value: r.guess,
        label: r.name,
        color: r.color,
        initials: getInitials(r.name, `J${i + 1}`)
      }));

      renderWavelengthDial(dom.revealDialMount, {
        scale: g.currentScale,
        pointerValue: g.secretNumber,
        secretValue: g.secretNumber,
        interactive: false,
        guesses: pins
      });

      dom.revealResults.innerHTML = '';
      g.roundResults.forEach((r, i) => {
        const row = document.createElement('div');
        row.className = 'reveal-result-row';
        const diffTxt = r.diff === 0 ? 'Acerto exato!' : `Diferença de ${r.diff}`;
        row.innerHTML = `
          <div class="reveal-result-left">
            <span class="pawn-mini-badge" style="background:${r.color}">${Hub.escapeHtml(getInitials(r.name, `J${i + 1}`))}</span>
            <div class="reveal-result-meta">
              <strong>${Hub.escapeHtml(r.name)}</strong>
              <span class="muted small">Palpite: <strong>${r.guess}</strong> · ${diffTxt}</span>
            </div>
          </div>
          <span class="reveal-points-badge pts-${r.points}">+${r.points} ${r.points === 1 ? 'pt' : 'pts'}</span>
        `;
        dom.revealResults.appendChild(row);
      });

      const someoneWon = hasReachedTargetScore();
      if (someoneWon) {
        dom.btnNextRound.textContent = '🏆 Ver Pódio Final!';
      } else {
        dom.btnNextRound.textContent = g.rules.mode === 'solo' ? '➡ Próxima Ronda' : '➡ Próxima Equipa';
      }
    }
  }

  function hasReachedTargetScore() {
    const g = eState.game;
    if (!g) return false;
    const list = g.rules.mode === 'solo' ? g.players : g.teams;
    return list.some((entry) => entry.score >= g.rules.targetScore);
  }

  function finalizeRoundAndReveal() {
    const g = eState.game;
    const secret = g.secretNumber;
    const results = [];

    if (g.rules.mode === 'solo') {
      g.roundGuesses.forEach((entry) => {
        const player = g.players[entry.playerIndex];
        const diff = Math.abs(entry.value - secret);
        const pts = calculatePoints(entry.value, secret);
        player.score += pts;
        results.push({
          name: player.name,
          color: player.color,
          guess: entry.value,
          diff,
          points: pts
        });
      });
    } else {
      const team = g.teams[g.activeTeamIndex];
      const guessVal = g.roundGuesses[0].value;
      const diff = Math.abs(guessVal - secret);
      const pts = calculatePoints(guessVal, secret);
      team.score += pts;
      results.push({
        name: team.name,
        color: team.color,
        guess: guessVal,
        diff,
        points: pts
      });
    }

    g.roundResults = results;
    g.phase = 'reveal';
    saveEscalaState();

    const maxPts = Math.max(...results.map((r) => r.points), 0);
    if (maxPts >= 2) {
      Hub.playSuccessSound();
      Hub.vibrateDevice([70, 50, 100]);
    } else if (maxPts === 1) {
      Hub.playTone(587.33, 0.14, 0, 'sine', 0.14);
    }

    renderEscalaGame();
  }

  function handleNextRoundOrVictory() {
    const g = eState.game;
    if (!g) return;

    if (hasReachedTargetScore()) {
      g.phase = 'victory';
      g.active = false;
      saveEscalaState();

      if (typeof Hub.recordGameHistory === 'function') {
        const rawList = g.rules.mode === 'solo'
          ? g.players.map((p) => ({
              name: p.name,
              color: p.color,
              score: p.score,
              nicknameId: p.nicknameId || '',
              members: [],
              memberDetails: p.nicknameId ? [{ name: p.name, nicknameId: p.nicknameId }] : []
            }))
          : g.teams.map((t) => ({
              name: t.name,
              color: t.color,
              score: t.score,
              nicknameId: '',
              members: Array.isArray(t.players) ? t.players : [],
              memberDetails: Array.isArray(t.playerProfiles) ? t.playerProfiles : []
            }));
        const sorted = [...rawList].sort((a, b) => b.score - a.score);
        const topScore = sorted.length > 0 ? sorted[0].score : 0;
        const winners = sorted.filter((x) => x.score === topScore);

        Hub.recordGameHistory({
          gameId: 'escala',
          gameName: 'Na Escala (0–20)',
          gameIcon: '🎯',
          winnerLabel: winners.length === 1
            ? winners[0].name
            : `Empate: ${winners.map((w) => w.name).join(' & ')}`,
          winnerColor: winners[0] ? winners[0].color : '',
          winnerPointsLabel: `${topScore} pts`,
          summary: `${g.rules.mode === 'solo' ? 'Modo Solo' : 'Modo Equipas'} · ${g.roundNumber} ${g.roundNumber === 1 ? 'ronda' : 'rondas'}`,
          participants: sorted.map((item) => ({
            name: item.name,
            color: item.color,
            points: item.score,
            pointsLabel: `${item.score} pts`,
            nicknameId: item.nicknameId,
            members: item.members,
            memberDetails: item.memberDetails,
            isWinner: item.score === topScore
          }))
        });
      }

      Hub.playVictoryFanfare();
      Hub.vibrateDevice([120, 80, 120, 80, 320]);
      switchEscalaScreen('victory');
      renderEscalaVictory();
      return;
    }

    g.roundNumber += 1;
    if (g.rules.mode === 'solo') {
      g.narratorIndex = (g.narratorIndex + 1) % g.players.length;
    } else {
      const prevTeam = g.teams[g.activeTeamIndex];
      prevTeam.nextNarratorIndex = (prevTeam.nextNarratorIndex + 1) % prevTeam.players.length;
      g.activeTeamIndex = (g.activeTeamIndex + 1) % g.teams.length;
    }

    prepareNewRound();
  }

  function renderEscalaVictory() {
    const g = eState.game;
    if (!g) return;

    const list = g.rules.mode === 'solo'
      ? g.players.map((p) => ({ name: p.name, color: p.color, score: p.score, members: null }))
      : g.teams.map((t) => ({ name: t.name, color: t.color, score: t.score, members: t.players }));

    const sorted = [...list].sort((a, b) => b.score - a.score);
    const topScore = sorted[0].score;
    const winners = sorted.filter((x) => x.score === topScore);

    if (winners.length === 1) {
      dom.victoryWinner.textContent = winners[0].name;
      dom.victoryWinner.style.color = winners[0].color;
      dom.victorySubtitle.textContent = winners[0].members
        ? `Jogadores: ${winners[0].members.join(' • ')} (${topScore} pontos)`
        : `Venceu com ${topScore} pontos (alvo: ${g.rules.targetScore} pts)!`;
    } else {
      dom.victoryWinner.textContent = `Empate no Topo!`;
      dom.victoryWinner.style.color = '#fbbf24';
      dom.victorySubtitle.textContent = `${winners.map((w) => w.name).join(' & ')} com ${topScore} pontos!`;
    }

    const medals = ['🥇', '🥈', '🥉'];
    dom.victoryPodium.innerHTML = '';
    sorted.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = `podium-row ${idx === 0 ? 'is-first' : ''}`;
      row.innerHTML = `
        <div class="reveal-result-left">
          <span class="podium-rank">${medals[idx] || `${idx + 1}.º`}</span>
          <span class="balance-dot" style="background:${entry.color}"></span>
          <strong>${Hub.escapeHtml(entry.name)}</strong>
        </div>
        <strong>${entry.score} pts</strong>
      `;
      dom.victoryPodium.appendChild(row);
    });

    Hub.startConfetti();
  }

  /* ------------------------------------------------------------------------
     Modal de Regras Contextual
     ------------------------------------------------------------------------ */
  function syncRulesModal(currentHubArea) {
    const inEscala = currentHubArea === 'escala';
    const locked = inEscala && isEscalaInProgress();
    dom.modalLockedSummary.classList.toggle('hidden', !locked);
    dom.modalControls.classList.toggle('hidden', !inEscala || eState.view === 'setup');

    if (locked) {
      const r = eState.game.rules;
      let themesText = '✨ Temas: Todos';
      if (r.sourceMode === 'personalizado') {
        themesText = '✏️ Modo: Personalizado';
      } else if (r.sourceMode === 'themes' && Array.isArray(r.selectedThemes)) {
        themesText = `🏷️ Temas: ${r.selectedThemes.map((k) => Hub.formatThemeMeta(k).label).join(', ')}`;
      }
      const pills = [
        r.mode === 'solo' ? '👤 Modo: Solo' : '👥 Modo: Equipas',
        themesText,
        `🎯 Alvo: ${r.targetScore} pts`
      ];
      dom.modalLockedList.innerHTML = pills
        .map((txt) => `<span class="locked-summary-pill">${Hub.escapeHtml(txt)}</span>`)
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     Eventos
     ------------------------------------------------------------------------ */
  function bindEscalaEvents() {
    // Retomar / Descartar
    dom.btnResume.addEventListener('click', () => {
      if (!eState.game) return;
      switchEscalaScreen(eState.game.phase === 'victory' ? 'victory' : 'game');
      if (eState.game.phase === 'victory') renderEscalaVictory();
      else renderEscalaGame();
    });
    dom.btnDiscard.addEventListener('click', discardEscalaGameToSetup);

    // Modo Solo / Equipas
    const setMode = (mode) => {
      if (isEscalaInProgress()) return;
      eState.setup.mode = mode;
      saveEscalaState();
      renderEscalaSetup();
    };
    dom.btnModeSolo.addEventListener('click', () => setMode('solo'));
    dom.btnModeTeams.addEventListener('click', () => setMode('teams'));

    // Seleção de Temas / Personalizado
    dom.btnThemesAll.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.sourceMode = 'all';
      eState.setup.selectedThemes = ['all'];
      saveEscalaState();
      renderEscalaThemePicker(false);
    });

    dom.btnThemeCustom.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.sourceMode = 'personalizado';
      eState.setup.selectedThemes = [];
      saveEscalaState();
      renderEscalaThemePicker(false);
    });

    // Pontuação Alvo (Presets + Personalizado)
    dom.targetPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || btn.disabled || isEscalaInProgress()) return;
      eState.setup.targetScore = Number(btn.dataset.target) || 20;
      saveEscalaState();
      renderEscalaSetup();
    });

    dom.inputTarget.addEventListener('input', (e) => {
      if (isEscalaInProgress()) return;
      const v = Number(e.target.value);
      if (!Number.isNaN(v) && v >= 4 && v <= 200) {
        eState.setup.targetScore = v;
        dom.targetPresets.querySelectorAll('.pill-btn').forEach((btn) => {
          btn.classList.toggle('active', Number(btn.dataset.target) === v);
        });
        saveEscalaState();
      }
    });

    // Steppers Solo
    dom.btnSoloMinus.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.soloCount = Hub.clamp(eState.setup.soloCount - 1, 2, 16);
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });
    dom.btnSoloPlus.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.soloCount = Hub.clamp(eState.setup.soloCount + 1, 2, 16);
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });

    // Steppers Equipas
    dom.btnTeamsMinus.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.teamCount = Hub.clamp(eState.setup.teamCount - 1, 2, 6);
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });
    dom.btnTeamsPlus.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.teamCount = Hub.clamp(eState.setup.teamCount + 1, 2, 6);
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });
    dom.btnTPlayersMinus.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.teamPlayerCount = Hub.clamp(eState.setup.teamPlayerCount - 1, eState.setup.teamCount * 2, 30);
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });
    dom.btnTPlayersPlus.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.teamPlayerCount = Hub.clamp(eState.setup.teamPlayerCount + 1, eState.setup.teamCount * 2, 30);
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });

    dom.btnDistAuto.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.distributionMode = 'auto';
      syncEscalaSetupArrays();
      saveEscalaState();
      renderEscalaSetup();
    });
    dom.btnDistManual.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      eState.setup.distributionMode = 'manual';
      saveEscalaState();
      renderEscalaSetup();
    });
    dom.btnShuffle.addEventListener('click', () => {
      if (isEscalaInProgress()) return;
      const shuffled = Hub.shuffleArray(eState.setup.teamPlayers);
      shuffled.forEach((p, idx) => {
        p.teamIndex = idx % eState.setup.teamCount;
      });
      eState.setup.teamPlayers = shuffled;
      saveEscalaState();
      renderEscalaSetup();
      Hub.showToast('🔀 Jogadores baralhados pelas equipas!', 'success');
    });

    // Começar Partida
    dom.btnStart.addEventListener('click', startEscalaGame);

    // Fase Personalizada
    dom.btnConfirmCustom.addEventListener('click', () => {
      const left = dom.inputCustomLeft.value.trim();
      const right = dom.inputCustomRight.value.trim();
      if (!left || !right) {
        dom.customError.textContent = 'Preenche ambos os extremos (Esquerda 0 e Direita 20) para avançar.';
        dom.customError.classList.remove('hidden');
        return;
      }
      dom.customError.classList.add('hidden');
      eState.game.currentScale = { esquerda: left, direita: right, tema: 'custom', _key: 'custom' };
      eState.game.phase = 'narrator_pass';
      saveEscalaState();
      renderEscalaGame();
    });

    // Fase Privacidade Narrador -> Ver Número Secreto (0..20)
    dom.btnShowSecret.addEventListener('click', () => {
      const g = eState.game;
      if (!g) return;
      if (typeof g.secretNumber !== 'number') {
        g.secretNumber = Math.floor(Math.random() * 21);
      }
      g.phase = 'narrator_secret';
      saveEscalaState();
      Hub.playTone(523.25, 0.1, 0, 'sine', 0.12);
      renderEscalaGame();
    });

    // Esconder Número Secreto -> Começar Votação
    dom.btnHideSecret.addEventListener('click', () => {
      const g = eState.game;
      if (!g) return;
      if (g.rules.mode === 'solo') {
        g.phase = 'voter_pass';
      } else {
        g.phase = 'vote';
      }
      saveEscalaState();
      renderEscalaGame();
    });

    // Solo: Passar para ecrã de voto do jogador
    dom.btnOpenVote.addEventListener('click', () => {
      if (!eState.game) return;
      eState.game.phase = 'vote';
      saveEscalaState();
      renderEscalaGame();
    });

    // Controlos do Mostrador (Slider + Botões -/+)
    dom.voteSlider.addEventListener('input', (e) => {
      updateInteractiveDialVisual(Number(e.target.value));
    });
    dom.btnDialMinus.addEventListener('click', () => {
      updateInteractiveDialVisual(currentVoteValue - 1);
    });
    dom.btnDialPlus.addEventListener('click', () => {
      updateInteractiveDialVisual(currentVoteValue + 1);
    });

    // Confirmar Palpite
    dom.btnSubmitVote.addEventListener('click', () => {
      const g = eState.game;
      if (!g || g.phase !== 'vote') return;

      if (g.rules.mode === 'solo') {
        const voterIdx = g.voterQueue[g.voterCursor];
        g.roundGuesses.push({ playerIndex: voterIdx, value: currentVoteValue });
        g.voterCursor += 1;

        if (g.voterCursor < g.voterQueue.length) {
          g.phase = 'voter_pass';
          saveEscalaState();
          Hub.playTone(440, 0.08, 0, 'sine', 0.1);
          renderEscalaGame();
        } else {
          finalizeRoundAndReveal();
        }
      } else {
        g.roundGuesses.push({ teamIndex: g.activeTeamIndex, value: currentVoteValue });
        finalizeRoundAndReveal();
      }
    });

    // Próxima Ronda / Pódio Final
    dom.btnNextRound.addEventListener('click', handleNextRoundOrVictory);

    // Vitória
    dom.btnPlayAgain.addEventListener('click', startEscalaSameConfigNewGame);
    dom.btnVictorySetup.addEventListener('click', () => {
      Hub.stopConfetti();
      eState.game = null;
      eState.view = 'setup';
      saveEscalaState();
      switchEscalaScreen('setup');
      renderEscalaSetup();
    });
    dom.btnVictoryHub.addEventListener('click', () => Hub.openHubScreen());

    // Modal de Regras (controlos de Na Escala)
    dom.btnModalSetup.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      switchEscalaScreen('setup');
      renderEscalaSetup();
    });
    dom.btnModalNewGame.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      discardEscalaGameToSetup();
    });
  }

  /* ------------------------------------------------------------------------
     Registo no Hub & Inicialização
     ------------------------------------------------------------------------ */
  async function initEscala() {
    loadEscalaState();
    bindEscalaEvents();

    try {
      await loadScaleDecks();
    } catch (err) {
      console.error('Erro ao carregar os baralhos de Na Escala:', err);
    }

    Hub.registerEscalaController({
      open() {
        if (eState.game && eState.game.active && eState.view === 'game') {
          switchEscalaScreen('game');
          renderEscalaGame();
        } else if (eState.game && eState.game.phase === 'victory' && eState.view === 'victory') {
          switchEscalaScreen('victory');
          renderEscalaVictory();
        } else {
          switchEscalaScreen('setup');
          renderEscalaSetup();
        }
      },
      isGameInProgress: isEscalaInProgress,
      isActivelyPlaying() {
        return isEscalaInProgress() && eState.view === 'game';
      },
      syncRulesModal
    });
  }

  initEscala();
})();
