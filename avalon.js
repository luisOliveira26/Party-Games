/* ==========================================================================
   Avalon (Modo Mesa / Baralho Normal de Cartas) — Assistente Completo
   ========================================================================== */

(() => {
  'use strict';

  const AVALON_STORAGE_KEY = 'party_hub_avalon_v1';
  const Hub = window.PartyHub;
  if (!Hub) return;

  // Tabela oficial Avalon (5 a 10 jogadores)
  const AVALON_TABLE = {
    5:  { good: 3, evil: 2, missions: [2, 3, 2, 3, 3], m4TwoFailsOfficial: false },
    6:  { good: 4, evil: 2, missions: [2, 3, 4, 3, 4], m4TwoFailsOfficial: false },
    7:  { good: 4, evil: 3, missions: [2, 3, 3, 4, 4], m4TwoFailsOfficial: true  },
    8:  { good: 5, evil: 3, missions: [3, 4, 4, 5, 5], m4TwoFailsOfficial: true  },
    9:  { good: 6, evil: 3, missions: [3, 4, 4, 5, 5], m4TwoFailsOfficial: true  },
    10: { good: 6, evil: 4, missions: [3, 4, 4, 5, 5], m4TwoFailsOfficial: true  }
  };

  let aState = createDefaultAvalonState();
  let pauseTimerId = null;

  const $ = (id) => document.getElementById(id);

  const dom = {
    screenSetup: $('screen-avalon-setup'),
    screenGame: $('screen-avalon-game'),
    screenVictory: $('screen-avalon-victory'),

    // Setup
    resumeBanner: $('avalon-resume-banner'),
    resumeSubtitle: $('avalon-resume-subtitle'),
    btnResume: $('btn-avalon-resume'),
    btnDiscard: $('btn-avalon-discard'),

    setupRulesCard: $('avalon-setup-rules-card'),
    lockBanner: $('avalon-lock-banner'),
    balanceText: $('avalon-balance-text'),
    playerCountPills: $('avalon-player-count-pills'),
    goodCount: $('avalon-good-count'),
    evilCount: $('avalon-evil-count'),
    evilSlotsNote: $('avalon-evil-slots-note'),
    btnPreset: $('btn-avalon-preset'),
    togglePercival: $('toggle-avalon-percival'),
    toggleMorgana: $('toggle-avalon-morgana'),
    toggleMordred: $('toggle-avalon-mordred'),
    toggleOberon: $('toggle-avalon-oberon'),
    servantsNote: $('avalon-servants-note'),
    minionsNote: $('avalon-minions-note'),
    roleWarning: $('avalon-role-warning'),
    houseruleRow: $('avalon-houserule-row'),
    toggleM4Six: $('toggle-avalon-m4-six'),

    totalCardsBadge: $('avalon-total-cards-badge'),
    totalCardsFormula: $('avalon-total-cards-formula'),
    setupCardsGuide: $('avalon-setup-cards-guide'),
    setupMissionsNote: $('avalon-setup-missions-note'),
    setupMissionsPreview: $('avalon-setup-missions-preview'),
    btnStart: $('btn-avalon-start'),

    // Game Status
    goodScore: $('avalon-good-score'),
    evilScore: $('avalon-evil-score'),
    playersBadge: $('avalon-players-badge'),
    majorityBadge: $('avalon-majority-badge'),
    gameMissionsTrack: $('avalon-game-missions-track'),
    btnOpenNight: $('btn-avalon-open-night'),
    btnOpenCards: $('btn-avalon-open-cards'),
    btnOpenTutorial: $('btn-avalon-open-tutorial'),

    // Phase Night
    phaseNight: $('avalon-phase-night'),
    btnPause3s: $('btn-avalon-pause-3s'),
    pauseStatus: $('avalon-pause-status'),
    nightSteps: $('avalon-night-steps'),
    btnNightNextStep: $('btn-avalon-night-next-step'),
    btnFinishNight: $('btn-avalon-finish-night'),

    // Phase Round
    phaseRound: $('avalon-phase-round'),
    currentMissionTitle: $('avalon-current-mission-title'),
    missionFailRule: $('avalon-mission-fail-rule'),
    missionInstruction: $('avalon-mission-instruction'),
    voteThresholdText: $('avalon-vote-threshold-text'),
    rejectionsCounter: $('avalon-rejections-counter'),
    rejectionsDots: $('avalon-rejections-dots'),
    rejectionsWarning: $('avalon-rejections-warning'),
    voteActions: $('avalon-vote-actions'),
    btnTeamApproved: $('btn-avalon-team-approved'),
    btnTeamRejected: $('btn-avalon-team-rejected'),
    outcomePanel: $('avalon-mission-outcome-panel'),
    outcomeTitle: $('avalon-outcome-title'),
    outcomeHint: $('avalon-outcome-hint'),
    btnMissionSuccess: $('btn-avalon-mission-success'),
    btnMissionFail: $('btn-avalon-mission-fail'),
    btnOutcomeCancel: $('btn-avalon-outcome-cancel'),

    // Phase Assassin
    phaseAssassin: $('avalon-phase-assassin'),
    btnAssassinHit: $('btn-avalon-assassin-hit'),
    btnAssassinMiss: $('btn-avalon-assassin-miss'),

    // Victory
    victoryIcon: $('avalon-victory-icon'),
    victoryTitle: $('avalon-victory-title'),
    victoryReason: $('avalon-victory-reason'),
    victoryMissions: $('avalon-victory-missions'),
    btnPlayAgain: $('btn-avalon-play-again'),
    btnVictorySetup: $('btn-avalon-victory-setup'),
    btnVictoryHub: $('btn-avalon-victory-hub'),

    // Rules Modal (Avalon section)
    modalRules: $('modal-rules'),
    modalLockedSummary: $('modal-avalon-locked-summary'),
    modalLockedList: $('modal-avalon-locked-list'),
    modalCardsRef: $('modal-avalon-cards-ref'),
    modalControls: $('modal-avalon-controls'),
    btnModalSetup: $('btn-modal-avalon-setup'),
    btnModalNewGame: $('btn-modal-avalon-new-game')
  };

  /* ------------------------------------------------------------------------
     Estado Padrão, Sugestões & Persistência
     ------------------------------------------------------------------------ */
  function getRecommendedRoles(n) {
    if (n === 5) return { percival: false, morgana: false, mordred: false, oberon: false };
    if (n === 6) return { percival: true, morgana: true, mordred: false, oberon: false };
    if (n === 7) return { percival: true, morgana: true, mordred: false, oberon: false };
    if (n === 8) return { percival: true, morgana: true, mordred: false, oberon: false };
    if (n === 9) return { percival: true, morgana: true, mordred: true, oberon: false };
    return { percival: true, morgana: true, mordred: true, oberon: true };
  }

  function createDefaultAvalonState() {
    return {
      setup: {
        playerCount: 6,
        percival: true,
        morgana: true,
        mordred: false,
        oberon: false,
        m4TwoFailsSix: false
      },
      game: null,
      view: 'setup' // 'setup' | 'game' | 'victory'
    };
  }

  function loadAvalonState() {
    try {
      const raw = localStorage.getItem(AVALON_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const def = createDefaultAvalonState();
      aState = {
        ...def,
        ...parsed,
        setup: { ...def.setup, ...(parsed.setup || {}) }
      };
      aState.setup.playerCount = Hub.clamp(Number(aState.setup.playerCount) || 6, 5, 10);
      enforceEvilSlotLimits(aState.setup);
    } catch (err) {
      console.warn('Não foi possível restaurar o estado de Avalon:', err);
      aState = createDefaultAvalonState();
    }
  }

  function saveAvalonState() {
    try {
      localStorage.setItem(AVALON_STORAGE_KEY, JSON.stringify(aState));
    } catch (err) {
      console.warn('Falha ao guardar Avalon:', err);
    }
    Hub.refreshHubBadges();
  }

  function isAvalonInProgress() {
    return Boolean(aState.game && aState.game.active && aState.game.phase !== 'victory');
  }

  function getActiveConfig() {
    return isAvalonInProgress() && aState.game.config ? aState.game.config : aState.setup;
  }

  function getApprovalThreshold(n) {
    return Math.floor(n / 2) + 1;
  }

  function missionRequiresTwoFails(cfg, missionIdx) {
    if (missionIdx !== 3) return false; // apenas Missão 4 (índice 3)
    const table = AVALON_TABLE[cfg.playerCount];
    if (!table) return false;
    return table.m4TwoFailsOfficial || (cfg.playerCount === 6 && Boolean(cfg.m4TwoFailsSix));
  }

  function countOptionalEvil(cfg) {
    return (cfg.morgana ? 1 : 0) + (cfg.mordred ? 1 : 0) + (cfg.oberon ? 1 : 0);
  }

  function enforceEvilSlotLimits(cfg) {
    const table = AVALON_TABLE[cfg.playerCount] || AVALON_TABLE[6];
    const maxOptionalEvil = table.evil - 1;
    // Se reduziu jogadores, remove opcionais do fim para o início (Oberon -> Mordred -> Morgana)
    while (countOptionalEvil(cfg) > maxOptionalEvil) {
      if (cfg.oberon) cfg.oberon = false;
      else if (cfg.mordred) cfg.mordred = false;
      else if (cfg.morgana) cfg.morgana = false;
      else break;
    }
  }

  /* ------------------------------------------------------------------------
     Cálculo Dinâmico de Cartas do Baralho
     ------------------------------------------------------------------------ */
  function formatCardNumberRange(count, suitSymbol) {
    if (count <= 0) return '';
    if (count === 1) return `2${suitSymbol}`;
    if (count === 2) return `2${suitSymbol}, 3${suitSymbol}`;
    const lastRank = 1 + count; // count=3 -> 4; count=4 -> 5; count=5 -> 6
    return `2${suitSymbol} a ${lastRank}${suitSymbol}`;
  }

  function computeDeckPlan(cfg) {
    const n = cfg.playerCount;
    const table = AVALON_TABLE[n];
    const maxMission = Math.max(...table.missions);
    const servantsCount = table.good - 1 - (cfg.percival ? 1 : 0);
    const minionsCount = table.evil - 1 - countOptionalEvil(cfg);

    const identityCards = [];

    // Lado do Bem
    identityCards.push({
      chip: 'K♥',
      chipClass: 'is-red',
      cardLabel: 'Rei de Copas',
      role: 'Merlin (Bem)',
      desc: cfg.mordred
        ? 'Sabe quem são os Maus (exceto o Mordred, que fica escondido).'
        : 'Sabe quem são todos os jogadores do Mal.'
    });

    if (cfg.percival) {
      identityCards.push({
        chip: 'Q♥',
        chipClass: 'is-red',
        cardLabel: 'Dama de Copas',
        role: 'Percival (Bem)',
        desc: cfg.morgana
          ? 'Vê quem são o Merlin e a Morgana, sem saber qual é qual.'
          : 'Vê quem é o Merlin na Noite Inicial.'
      });
    }

    if (servantsCount > 0) {
      const range = formatCardNumberRange(servantsCount, '♥');
      identityCards.push({
        chip: `${servantsCount}× ♥`,
        chipClass: 'is-red',
        cardLabel: `${range} de Copas`,
        role: `${servantsCount} ${servantsCount === 1 ? 'Servo Leal de Artur' : 'Servos Leais de Artur'} (Bem)`,
        desc: 'Não têm informação secreta. Ajudam o Bem a vencer 3 missões.'
      });
    }

    // Lado do Mal
    identityCards.push({
      chip: 'K♠',
      chipClass: 'is-black',
      cardLabel: 'Rei de Espadas',
      role: 'Assassino (Mal)',
      desc: 'Se o Bem vencer 3 missões, tenta apontar quem é o Merlin para roubar a vitória.'
    });

    if (cfg.morgana) {
      identityCards.push({
        chip: 'Q♠',
        chipClass: 'is-black',
        cardLabel: 'Dama de Espadas',
        role: 'Morgana (Mal)',
        desc: 'Finge ser o Merlin perante o Percival.'
      });
    }

    if (cfg.mordred) {
      identityCards.push({
        chip: 'J♠',
        chipClass: 'is-black',
        cardLabel: 'Valete de Espadas',
        role: 'Mordred (Mal)',
        desc: 'Invisível para o Merlin (não levanta o polegar para ele).'
      });
    }

    if (cfg.oberon) {
      identityCards.push({
        chip: 'A♠',
        chipClass: 'is-black',
        cardLabel: 'Ás de Espadas',
        role: 'Oberon (Mal)',
        desc: 'Não conhece os outros Maus e não é visto por eles (mas o Merlin vê-o).'
      });
    }

    if (minionsCount > 0) {
      const range = formatCardNumberRange(minionsCount, '♠');
      identityCards.push({
        chip: `${minionsCount}× ♠`,
        chipClass: 'is-black',
        cardLabel: `${range} de Espadas`,
        role: `${minionsCount} ${minionsCount === 1 ? 'Lacaio de Mordred' : 'Lacaios de Mordred'} (Mal)`,
        desc: 'Conhece os outros Maus e ajuda a sabotar missões.'
      });
    }

    const votingCount = n * 2;
    const missionCardsCount = maxMission * 2;
    const totalCards = n + votingCount + missionCardsCount + 1;

    return {
      n,
      good: table.good,
      evil: table.evil,
      servantsCount,
      minionsCount,
      maxMission,
      identityCards,
      votingCount,
      missionCardsCount,
      totalCards,
      formula: `${n} identidades + ${votingCount} votação (${n}♥/♦ + ${n}♠/♣) + ${missionCardsCount} missão (${maxMission}♥/♦ + ${maxMission}♠/♣) + 1 Joker`
    };
  }

  function formatSuitIconsHtml(text) {
    const escaped = Hub.escapeHtml(text);
    const icons = {
      '♥': '<svg class="suit-svg" viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 14.2S1.5 9.8 1.5 5.4A3.4 3.4 0 0 1 8 3.6a3.4 3.4 0 0 1 6.5 1.8C14.5 9.8 8 14.2 8 14.2z"/></svg>',
      '♦': '<svg class="suit-svg" viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 1.4L13.6 8 8 14.6 2.4 8 8 1.4z"/></svg>',
      '♠': '<svg class="suit-svg" viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 1.4S2 6 2 9.4a3.1 3.1 0 0 0 5.1 2.4c-.2 1-.7 1.9-1.6 2.8h5c-.9-.9-1.4-1.8-1.6-2.8A3.1 3.1 0 0 0 14 9.4C14 6 8 1.4 8 1.4z"/></svg>',
      '♣': '<svg class="suit-svg" viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><circle cx="8" cy="4.4" r="2.7"/><circle cx="4.6" cy="8.8" r="2.7"/><circle cx="11.4" cy="8.8" r="2.7"/><path d="M7.1 9.5L5.6 14.6h4.8L8.9 9.5H7.1z"/></svg>'
    };
    return escaped.replace(/[♥♦♠♣]/g, (m) => icons[m] || m);
  }

  function renderDeckGuideHtml(container, cfg) {
    const plan = computeDeckPlan(cfg);

    container.innerHTML = `
      <div class="avalon-card-group">
        <div class="avalon-card-group-title">
          <span>1. Identidades Secretas (1 por jogador)</span>
          <span class="badge badge-subtle">${plan.n} cartas</span>
        </div>
        ${plan.identityCards
          .map(
            (c) => `
          <div class="avalon-card-map-row">
            <span class="playing-card-chip ${c.chipClass}">${formatSuitIconsHtml(c.chip)}</span>
            <div class="avalon-card-map-desc">
              <strong>${Hub.escapeHtml(c.cardLabel)} → ${Hub.escapeHtml(c.role)}</strong>
              <span class="muted small">${Hub.escapeHtml(c.desc)}</span>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="avalon-card-group">
        <div class="avalon-card-group-title">
          <span>2. Votação da Mesa (2 por jogador)</span>
          <span class="badge badge-subtle">${plan.votingCount} cartas</span>
        </div>
        <div class="avalon-card-map-row">
          <span class="playing-card-chip is-red">${formatSuitIconsHtml(`${plan.n}× ♦/♥`)}</span>
          <div class="avalon-card-map-desc">
            <strong>${plan.n} Cartas Vermelhas → Aprovo a equipa</strong>
            <span class="muted small">Cada jogador recebe 1 carta vermelha para votar a favor.</span>
          </div>
        </div>
        <div class="avalon-card-map-row">
          <span class="playing-card-chip is-black">${formatSuitIconsHtml(`${plan.n}× ♣/♠`)}</span>
          <div class="avalon-card-map-desc">
            <strong>${plan.n} Cartas Pretas → Rejeito a equipa</strong>
            <span class="muted small">Cada jogador recebe 1 carta preta para votar contra.</span>
          </div>
        </div>
      </div>

      <div class="avalon-card-group">
        <div class="avalon-card-group-title">
          <span>3. Cartas de Missão (no centro da mesa)</span>
          <span class="badge badge-subtle">${plan.missionCardsCount} cartas</span>
        </div>
        <div class="avalon-card-map-row">
          <span class="playing-card-chip is-red">${formatSuitIconsHtml(`${plan.maxMission}× ♥/♦`)}</span>
          <div class="avalon-card-map-desc">
            <strong>${plan.maxMission} Cartas Vermelhas → Sucesso</strong>
            <span class="muted small">Para a maior missão de ${plan.n} jogadores (${plan.maxMission} membros).</span>
          </div>
        </div>
        <div class="avalon-card-map-row">
          <span class="playing-card-chip is-black">${formatSuitIconsHtml(`${plan.maxMission}× ♠/♣`)}</span>
          <div class="avalon-card-map-desc">
            <strong>${plan.maxMission} Cartas Pretas → Falha</strong>
            <span class="muted small">Entregues em pares (1 vermelha + 1 preta) apenas a quem vai à missão.</span>
          </div>
        </div>
      </div>

      <div class="avalon-card-group">
        <div class="avalon-card-group-title">
          <span>4. Marcador de Líder</span>
          <span class="badge badge-subtle">1 carta</span>
        </div>
        <div class="avalon-card-map-row">
          <span class="playing-card-chip is-joker"><svg class="suit-svg" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>Joker</span>
          <div class="avalon-card-map-desc">
            <strong>1 Joker → Líder da Ronda</strong>
            <span class="muted small">Fica à frente de quem propõe a equipa e passa à esquerda a cada nova proposta.</span>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Guião Dinâmico da Noite Inicial (Adaptado Exatamente aos Papéis Ativos)
     ------------------------------------------------------------------------ */
  function joinListPt(items) {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
  }

  function buildNightScriptSteps(cfg) {
    const plan = computeDeckPlan(cfg);
    const steps = [];

    // 1. Abertura
    steps.push({
      title: '1. Todos fecham os olhos',
      pause: false,
      text: '«Todos fecham os olhos e colocam o punho fechado na mesa à sua frente.»'
    });

    // 2. Maus reconhecem-se
    const evilEyesList = ['Rei de Espadas (Assassino)'];
    if (cfg.morgana) evilEyesList.push('Dama de Espadas (Morgana)');
    if (cfg.mordred) evilEyesList.push('Valete de Espadas (Mordred)');
    if (plan.minionsCount > 0) {
      const range = formatCardNumberRange(plan.minionsCount, '♠');
      evilEyesList.push(`${range} de Espadas (${plan.minionsCount === 1 ? 'Lacaio' : 'Lacaios'})`);
    }

    const oberonEyesNote = cfg.oberon
      ? ' ATENÇÃO: o Ás de Espadas (Oberon) mantém os olhos FECHADOS!'
      : '';

    steps.push({
      title: '2. Os Maus reconhecem-se',
      pause: true,
      text: `«Apenas os Maus — ${joinListPt(evilEyesList)} — abram os olhos e olhem-se em silêncio para saberem quem são os vossos aliados.${oberonEyesNote}» (Pausa de 3s) → «Maus, fechem os olhos.»`
    });

    // 3. Merlin vê os Maus
    let merlinThumbsNote = 'Todos os Maus levantam o polegar';
    if (cfg.mordred && cfg.oberon) {
      merlinThumbsNote = 'Todos os Maus — incluindo o Ás de Espadas (Oberon), mas EXCETO o Valete de Espadas (Mordred) — levantam o polegar';
    } else if (cfg.mordred) {
      merlinThumbsNote = 'Todos os Maus — EXCETO o Valete de Espadas (Mordred, que mantém o punho fechado) — levantam o polegar';
    } else if (cfg.oberon) {
      merlinThumbsNote = 'Todos os Maus — incluindo o Ás de Espadas (Oberon) — levantam o polegar';
    }

    steps.push({
      title: '3. Merlin vê os Maus',
      pause: true,
      text: `«${merlinThumbsNote}. Rei de Copas (Merlin), abre os olhos e observa os polegares levantados.» (Pausa de 3s) → «Merlin fecha os olhos. Todos baixam os polegares.»`
    });

    // 4. Percival (apenas se ativo!)
    if (cfg.percival) {
      const percivalCue = cfg.morgana
        ? 'Rei de Copas (Merlin) e Dama de Espadas (Morgana), levantem o polegar. Dama de Copas (Percival), abre os olhos e vê os dois polegares — um é o Merlin, o outro é a Morgana!'
        : 'Rei de Copas (Merlin), levanta o polegar. Dama de Copas (Percival), abre os olhos e vê quem é o teu Merlin.';

      steps.push({
        title: '4. Percival vê o Merlin',
        pause: true,
        text: `«${percivalCue}» (Pausa de 3s) → «Percival fecha os olhos. Baixem os polegares.»`
      });
    }

    // 5. Fecho
    steps.push({
      title: `${steps.length + 1}. Abrir os olhos`,
      pause: false,
      text: '«Confirmem que todos estão de olhos fechados e punhos pousados... 3, 2, 1 — podem todos abrir os olhos! Começa a Missão 1.»'
    });

    return steps;
  }

  /* ------------------------------------------------------------------------
     Renderização da Tabela de 5 Missões
     ------------------------------------------------------------------------ */
  function renderMissionsTrack(container, cfg, results = [], activeMissionIdx = -1) {
    const table = AVALON_TABLE[cfg.playerCount];
    container.innerHTML = '';

    table.missions.forEach((size, idx) => {
      const outcome = results[idx] || null; // 'good' | 'evil' | null
      const twoFails = missionRequiresTwoFails(cfg, idx);
      const isCurrent = idx === activeMissionIdx;

      const node = document.createElement('div');
      node.className = `mission-node ${isCurrent ? 'is-current' : ''} ${outcome === 'good' ? 'is-good' : outcome === 'evil' ? 'is-evil' : ''}`;
      node.dataset.missionIndex = String(idx);

      let resultHtml = '';
      if (outcome === 'good') resultHtml = '<span class="mission-node-result" title="Vitória do Bem">🛡️</span>';
      else if (outcome === 'evil') resultHtml = '<span class="mission-node-result" title="Sabotada pelo Mal">⚔️</span>';

      node.innerHTML = `
        <span class="mission-node-label">M${idx + 1}</span>
        <span class="mission-node-size">${size}${twoFails ? '*' : ''}</span>
        ${twoFails ? '<span class="mission-node-twofails">2 falhas</span>' : ''}
        ${resultHtml}
      `;
      container.appendChild(node);
    });
  }

  /* ------------------------------------------------------------------------
     Ecrã 1: Configuração Pré-Jogo
     ------------------------------------------------------------------------ */
  function renderAvalonSetup() {
    const locked = isAvalonInProgress();
    const cfg = locked ? aState.game.config : aState.setup;
    const table = AVALON_TABLE[cfg.playerCount];
    const maxOptionalEvil = table.evil - 1;
    const usedOptionalEvil = countOptionalEvil(cfg);

    // Banner de retomar partida
    if (locked) {
      const g = aState.game;
      dom.resumeSubtitle.textContent = `${cfg.playerCount} jogadores • Bem ${g.goodWins} – ${g.evilWins} Mal • Missão ${Math.min(5, g.currentMissionIndex + 1)}`;
      dom.resumeBanner.classList.remove('hidden');
    } else {
      dom.resumeBanner.classList.add('hidden');
    }

    dom.setupRulesCard.classList.toggle('is-rules-locked', locked);
    dom.lockBanner.classList.toggle('hidden', !locked);

    // Botões 5–10
    dom.playerCountPills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('active', Number(btn.dataset.players) === cfg.playerCount);
    });

    const threshold = getApprovalThreshold(cfg.playerCount);
    dom.balanceText.textContent = `${cfg.playerCount} jogadores: ${table.good} do Bem · ${table.evil} do Mal · Maioria: ${threshold}+ votos`;
    dom.goodCount.textContent = String(table.good);
    dom.evilCount.textContent = String(table.evil);
    dom.evilSlotsNote.textContent = `Especiais: ${usedOptionalEvil} / ${maxOptionalEvil}`;
    dom.btnPreset.disabled = locked;

    // Toggles de papéis opcionais
    dom.togglePercival.disabled = locked;
    dom.togglePercival.checked = Boolean(cfg.percival);

    const evilFull = usedOptionalEvil >= maxOptionalEvil;
    dom.toggleMorgana.checked = Boolean(cfg.morgana);
    dom.toggleMorgana.disabled = locked || (!cfg.morgana && evilFull);

    dom.toggleMordred.checked = Boolean(cfg.mordred);
    dom.toggleMordred.disabled = locked || (!cfg.mordred && evilFull);

    dom.toggleOberon.checked = Boolean(cfg.oberon);
    dom.toggleOberon.disabled = locked || (!cfg.oberon && evilFull);

    const plan = computeDeckPlan(cfg);
    dom.servantsNote.textContent = `+ ${plan.servantsCount} ${plan.servantsCount === 1 ? 'Servo Leal de Artur' : 'Servos Leais de Artur'} (cartas vermelhas normais)`;
    dom.minionsNote.textContent = plan.minionsCount > 0
      ? `+ ${plan.minionsCount} ${plan.minionsCount === 1 ? 'Lacaio de Mordred' : 'Lacaios de Mordred'} (cartas pretas normais)`
      : 'Todas as vagas do Mal estão preenchidas por papéis especiais.';

    // Dica de equilíbrio Percival <-> Morgana
    if (cfg.morgana && !cfg.percival) {
      dom.roleWarning.textContent = '💡 Dica: a Morgana só tem efeito se o Percival também estiver ativo.';
      dom.roleWarning.classList.remove('hidden');
    } else {
      dom.roleWarning.classList.add('hidden');
    }

    // House rule 6 jogadores
    dom.houseruleRow.classList.toggle('hidden', cfg.playerCount !== 6);
    dom.toggleM4Six.disabled = locked;
    dom.toggleM4Six.checked = Boolean(cfg.m4TwoFailsSix);

    // Guia de preparação das cartas + total
    dom.totalCardsBadge.textContent = `Total: ${plan.totalCards} cartas`;
    dom.totalCardsFormula.textContent = plan.formula;
    renderDeckGuideHtml(dom.setupCardsGuide, cfg);

    // Pré-visualização das 5 missões
    const m4Two = missionRequiresTwoFails(cfg, 3);
    dom.setupMissionsNote.textContent = m4Two
      ? `Missões para ${cfg.playerCount} jogadores (a Missão 4 com * exige 2 falhas para ser sabotada).`
      : `Missões para ${cfg.playerCount} jogadores (basta 1 falha para sabotar qualquer missão).`;
    renderMissionsTrack(dom.setupMissionsPreview, cfg);
  }

  /* ------------------------------------------------------------------------
     Início & Gestão da Partida
     ------------------------------------------------------------------------ */
  function startAvalonGame() {
    const frozenConfig = isAvalonInProgress()
      ? { ...aState.game.config }
      : { ...aState.setup };

    aState.game = {
      active: true,
      config: frozenConfig,
      phase: 'night', // 'night' | 'round' | 'assassin' | 'victory'
      nightStepIndex: 0,
      currentMissionIndex: 0, // 0..4
      missionResults: [null, null, null, null, null],
      goodWins: 0,
      evilWins: 0,
      rejections: 0,
      awaitingMissionOutcome: false,
      winner: null, // 'good' | 'evil'
      winReason: ''
    };

    switchAvalonScreen('game');
    renderAvalonGame();
    Hub.showToast('🌙 Partida de Avalon iniciada! Lê a Noite Inicial em voz alta.', 'success');
  }

  function startAvalonSameConfigNewGame() {
    if (!aState.game) {
      startAvalonGame();
      return;
    }
    Hub.stopConfetti();
    stopPauseTimer();
    const cfg = { ...aState.game.config };
    aState.game = {
      active: true,
      config: cfg,
      phase: 'night',
      nightStepIndex: 0,
      currentMissionIndex: 0,
      missionResults: [null, null, null, null, null],
      goodWins: 0,
      evilWins: 0,
      rejections: 0,
      awaitingMissionOutcome: false,
      winner: null,
      winReason: ''
    };
    switchAvalonScreen('game');
    renderAvalonGame();
    Hub.showToast('🔄 Nova partida de Avalon pronta!', 'success');
  }

  function discardAvalonGameToSetup() {
    Hub.stopConfetti();
    stopPauseTimer();
    aState.game = null;
    aState.view = 'setup';
    saveAvalonState();
    switchAvalonScreen('setup');
    renderAvalonSetup();
    Hub.showToast('Partida de Avalon terminada. Opções desbloqueadas!', 'info');
  }

  function switchAvalonScreen(viewName) {
    aState.view = viewName;
    Hub.hideAllScreens();
    dom.screenSetup.classList.toggle('hidden', viewName !== 'setup');
    dom.screenGame.classList.toggle('hidden', viewName !== 'game');
    dom.screenVictory.classList.toggle('hidden', viewName !== 'victory');
    if (viewName !== 'victory') Hub.stopConfetti();
    saveAvalonState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Temporizador de Pausa de 3 Segundos (Noite Inicial)
     ------------------------------------------------------------------------ */
  function stopPauseTimer() {
    if (pauseTimerId) {
      clearInterval(pauseTimerId);
      pauseTimerId = null;
    }
  }

  function runThreeSecondPause() {
    Hub.markUserInteraction();
    stopPauseTimer();
    let left = 3;
    dom.btnPause3s.disabled = true;
    dom.btnPause3s.textContent = `⏱ ${left}s...`;
    dom.pauseStatus.textContent = 'Silêncio na mesa... (3 segundos)';
    Hub.playTone(440, 0.08, 0, 'sine', 0.1);

    pauseTimerId = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        stopPauseTimer();
        dom.btnPause3s.disabled = false;
        dom.btnPause3s.textContent = '⏱ Pausa 3s';
        dom.pauseStatus.textContent = '✓ 3 segundos concluídos — podes continuar a ler!';
        Hub.playTone(659.25, 0.14, 0, 'triangle', 0.14);
        Hub.vibrateDevice(60);
      } else {
        dom.btnPause3s.textContent = `⏱ ${left}s...`;
        dom.pauseStatus.textContent = `Aguarda... ${left}s`;
      }
    }, 1000);
  }

  /* ------------------------------------------------------------------------
     Ecrã 2: Renderização do Jogo (Noite / Ronda / Assassino)
     ------------------------------------------------------------------------ */
  function renderAvalonGame() {
    const g = aState.game;
    if (!g) {
      switchAvalonScreen('setup');
      renderAvalonSetup();
      return;
    }

    if (g.phase === 'victory') {
      switchAvalonScreen('victory');
      renderAvalonVictory();
      return;
    }

    const cfg = g.config;
    const table = AVALON_TABLE[cfg.playerCount];
    const threshold = getApprovalThreshold(cfg.playerCount);

    // Barra superior de placar & missões
    dom.goodScore.textContent = String(g.goodWins);
    dom.evilScore.textContent = String(g.evilWins);
    dom.playersBadge.textContent = `${cfg.playerCount} jogadores`;
    dom.majorityBadge.textContent = `Maioria: ${threshold}+ votos`;

    const activeIdx = g.phase === 'round' ? g.currentMissionIndex : -1;
    renderMissionsTrack(dom.gameMissionsTrack, cfg, g.missionResults, activeIdx);

    dom.phaseNight.classList.toggle('hidden', g.phase !== 'night');
    dom.phaseRound.classList.toggle('hidden', g.phase !== 'round');
    dom.phaseAssassin.classList.toggle('hidden', g.phase !== 'assassin');

    if (g.phase === 'night') {
      renderNightPhase(cfg, g);
      return;
    }

    if (g.phase === 'round') {
      const mIdx = g.currentMissionIndex;
      const mNum = mIdx + 1;
      const mSize = table.missions[mIdx];
      const twoFails = missionRequiresTwoFails(cfg, mIdx);

      dom.currentMissionTitle.textContent = `Missão ${mNum} (${mSize} jogadores)`;
      dom.missionFailRule.textContent = twoFails ? '⚠️ Exige 2 falhas*' : '1 falha sabota';
      dom.missionFailRule.className = `badge ${twoFails ? 'badge-gold' : 'badge-subtle'}`;

      dom.missionInstruction.innerHTML = `O <strong>Líder (Joker)</strong> propõe <strong>${mSize} jogadores</strong> para a Missão ${mNum}.`;
      dom.voteThresholdText.innerHTML = `Votação na mesa: são precisos pelo menos <strong>${threshold} votos Vermelhos</strong> (de ${cfg.playerCount}) para aprovar a equipa.`;

      // Rejeições seguidas (0/5)
      dom.rejectionsCounter.textContent = `${g.rejections} / 5`;
      dom.rejectionsDots.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const dot = document.createElement('span');
        dot.className = `rejection-dot ${i < g.rejections ? 'is-filled' : ''}`;
        dom.rejectionsDots.appendChild(dot);
      }
      dom.rejectionsWarning.classList.toggle('hidden', g.rejections < 4);

      // Sub-estado: votação vs resultado da missão
      dom.voteActions.classList.toggle('hidden', g.awaitingMissionOutcome);
      dom.outcomePanel.classList.toggle('hidden', !g.awaitingMissionOutcome);

      if (g.awaitingMissionOutcome) {
        dom.outcomeTitle.textContent = `Resultado da Missão ${mNum} (${mSize} cartas)`;
        dom.outcomeHint.textContent = twoFails
          ? `⚠️ Regra da Missão 4: são necessárias 2 ou mais cartas Pretas (Falha) para sabotar esta missão!`
          : `Basta 1 carta Preta (Falha) no monte baralhado para a missão ser sabotada pelo Mal.`;
      }
    }
  }

  function renderNightPhase(cfg, g) {
    const steps = buildNightScriptSteps(cfg);
    g.nightStepIndex = Hub.clamp(g.nightStepIndex || 0, 0, steps.length - 1);

    dom.nightSteps.innerHTML = '';
    steps.forEach((step, idx) => {
      const li = document.createElement('li');
      li.className = `night-step-item ${idx === g.nightStepIndex ? 'is-active' : idx < g.nightStepIndex ? 'is-done' : ''}`;
      li.innerHTML = `
        <div class="night-step-head">
          <span>${Hub.escapeHtml(step.title)}</span>
          ${step.pause ? '<span>⏱ Pausa 3s</span>' : ''}
        </div>
        <div class="night-step-speech">${Hub.escapeHtml(step.text)}</div>
      `;
      li.addEventListener('click', () => {
        g.nightStepIndex = idx;
        saveAvalonState();
        renderNightPhase(cfg, g);
      });
      dom.nightSteps.appendChild(li);
    });

    const isLast = g.nightStepIndex >= steps.length - 1;
    dom.btnNightNextStep.disabled = isLast;
    dom.btnNightNextStep.textContent = isLast ? '✓ Fim do Guião' : '▶ Próxima Fala';
    dom.btnFinishNight.textContent = `☀️ Ir para Missão ${Math.min(5, g.currentMissionIndex + 1)}`;
  }

  /* ------------------------------------------------------------------------
     Resolução de Votações, Missões & Disparo do Assassino
     ------------------------------------------------------------------------ */
  function finishAvalonVictory(winner, reason) {
    const g = aState.game;
    if (!g) return;
    g.winner = winner;
    g.winReason = reason;
    g.phase = 'victory';
    g.active = false;
    g.awaitingMissionOutcome = false;
    saveAvalonState();

    if (typeof Hub.recordGameHistory === 'function') {
      const participants = [
        {
          name: 'Lado do Bem',
          color: '#3b82f6',
          points: g.goodWins,
          pointsLabel: `${g.goodWins} ${g.goodWins === 1 ? 'missão' : 'missões'}`,
          members: [],
          isWinner: winner === 'good'
        },
        {
          name: 'Lado do Mal',
          color: '#ef4444',
          points: g.evilWins,
          pointsLabel: `${g.evilWins} ${g.evilWins === 1 ? 'missão' : 'missões'}`,
          members: [],
          isWinner: winner === 'evil'
        }
      ].sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0));

      Hub.recordGameHistory({
        gameId: 'avalon',
        gameName: 'Avalon (Baralho)',
        gameIcon: '⚔️',
        winnerLabel: winner === 'good' ? 'Lado do Bem' : 'Lado do Mal',
        winnerColor: winner === 'good' ? '#3b82f6' : '#ef4444',
        winnerPointsLabel: `Bem ${g.goodWins} – ${g.evilWins} Mal`,
        summary: `${g.config.playerCount} jogadores · ${reason}`,
        participants
      });
    }

    Hub.playVictoryFanfare();
    Hub.vibrateDevice([120, 80, 120, 80, 320]);
    switchAvalonScreen('victory');
    renderAvalonVictory();
  }

  function recordMissionOutcome(side) {
    const g = aState.game;
    if (!g || g.phase !== 'round') return;

    const mIdx = g.currentMissionIndex;
    g.missionResults[mIdx] = side;
    g.awaitingMissionOutcome = false;
    g.rejections = 0;

    if (side === 'good') {
      g.goodWins += 1;
      Hub.playSuccessSound();
      Hub.vibrateDevice([70, 50, 100]);
    } else {
      g.evilWins += 1;
      Hub.playTone(311.13, 0.25, 0, 'sawtooth', 0.14);
      Hub.vibrateDevice([180, 80, 180]);
    }

    if (g.evilWins >= 3) {
      finishAvalonVictory('evil', 'O Mal sabotou 3 missões com sucesso!');
      return;
    }

    if (g.goodWins >= 3) {
      g.phase = 'assassin';
      saveAvalonState();
      renderAvalonGame();
      Hub.showToast('🗡️ O Bem venceu 3 missões! Hora do Disparo do Assassino!', 'warn');
      return;
    }

    g.currentMissionIndex += 1;
    saveAvalonState();
    renderAvalonGame();
    Hub.showToast(
      side === 'good'
        ? `🛡️ Missão ${mIdx + 1} bem-sucedida! Passa o Joker à esquerda para a Missão ${mIdx + 2}.`
        : `⚔️ Missão ${mIdx + 1} sabotada pelo Mal! Passa o Joker à esquerda para a Missão ${mIdx + 2}.`,
      side === 'good' ? 'success' : 'warn'
    );
  }

  function renderAvalonVictory() {
    const g = aState.game;
    if (!g) return;

    const goodWon = g.winner === 'good';
    dom.victoryIcon.textContent = goodWon ? '🛡️' : '⚔️';
    dom.victoryTitle.textContent = goodWon ? 'Vitória do Bem!' : 'Vitória do Mal!';
    dom.victoryTitle.style.color = goodWon ? '#3b82f6' : '#ef4444';
    dom.victoryReason.textContent = g.winReason;

    renderMissionsTrack(dom.victoryMissions, g.config, g.missionResults, -1);
    Hub.startConfetti();
  }

  /* ------------------------------------------------------------------------
     Modal de Regras & Consulta Rápida de Cartas
     ------------------------------------------------------------------------ */
  function syncRulesModal(currentHubArea) {
    const inAvalon = currentHubArea === 'avalon';
    const locked = inAvalon && isAvalonInProgress();
    const cfg = getActiveConfig();

    dom.modalLockedSummary.classList.toggle('hidden', !locked);
    dom.modalControls.classList.toggle('hidden', !inAvalon || aState.view === 'setup');

    if (locked) {
      const roles = ['Merlin', 'Assassino'];
      if (cfg.percival) roles.push('Percival');
      if (cfg.morgana) roles.push('Morgana');
      if (cfg.mordred) roles.push('Mordred');
      if (cfg.oberon) roles.push('Oberon');
      const pills = [
        `👥 ${cfg.playerCount} jogadores`,
        `🗳️ Maioria: ${getApprovalThreshold(cfg.playerCount)}+`,
        `🎭 ${roles.join(', ')}`
      ];
      dom.modalLockedList.innerHTML = pills
        .map((txt) => `<span class="locked-summary-pill">${Hub.escapeHtml(txt)}</span>`)
        .join('');
    }

    renderDeckGuideHtml(dom.modalCardsRef, cfg);
  }

  /* ------------------------------------------------------------------------
     Associação de Eventos
     ------------------------------------------------------------------------ */
  function bindAvalonEvents() {
    dom.btnResume.addEventListener('click', () => {
      if (!aState.game) return;
      switchAvalonScreen(aState.game.phase === 'victory' ? 'victory' : 'game');
      if (aState.game.phase === 'victory') renderAvalonVictory();
      else renderAvalonGame();
    });

    dom.btnDiscard.addEventListener('click', discardAvalonGameToSetup);

    // Seletor 5–10 jogadores (aplica sugestão equilibrada automaticamente)
    dom.playerCountPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || btn.disabled || isAvalonInProgress()) return;
      const n = Hub.clamp(Number(btn.dataset.players) || 6, 5, 10);
      aState.setup.playerCount = n;
      Object.assign(aState.setup, getRecommendedRoles(n));
      if (n !== 6) aState.setup.m4TwoFailsSix = false;
      saveAvalonState();
      renderAvalonSetup();
    });

    dom.btnPreset.addEventListener('click', () => {
      if (isAvalonInProgress()) return;
      Object.assign(aState.setup, getRecommendedRoles(aState.setup.playerCount));
      saveAvalonState();
      renderAvalonSetup();
      Hub.showToast(`✨ Papéis equilibrados aplicados para ${aState.setup.playerCount} jogadores!`, 'success');
    });

    const bindRoleToggle = (el, key) => {
      el.addEventListener('change', (e) => {
        if (isAvalonInProgress()) {
          e.target.checked = Boolean(aState.game.config[key]);
          return;
        }
        aState.setup[key] = e.target.checked;
        enforceEvilSlotLimits(aState.setup);
        saveAvalonState();
        renderAvalonSetup();
      });
    };

    bindRoleToggle(dom.togglePercival, 'percival');
    bindRoleToggle(dom.toggleMorgana, 'morgana');
    bindRoleToggle(dom.toggleMordred, 'mordred');
    bindRoleToggle(dom.toggleOberon, 'oberon');
    bindRoleToggle(dom.toggleM4Six, 'm4TwoFailsSix');

    // Começar Partida (abre Noite Inicial)
    dom.btnStart.addEventListener('click', startAvalonGame);

    // Ferramentas rápidas no jogo
    dom.btnOpenNight.addEventListener('click', () => {
      if (!aState.game || aState.game.phase === 'victory') return;
      aState.game.phase = 'night';
      saveAvalonState();
      renderAvalonGame();
    });

    dom.btnOpenCards.addEventListener('click', () => {
      Hub.openRulesModal();
      setTimeout(() => {
        dom.modalCardsRef.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    });

    dom.btnOpenTutorial.addEventListener('click', () => {
      Hub.openRulesModal();
    });

    // Noite Inicial
    dom.btnPause3s.addEventListener('click', runThreeSecondPause);

    dom.btnNightNextStep.addEventListener('click', () => {
      if (!aState.game) return;
      const steps = buildNightScriptSteps(aState.game.config);
      if (aState.game.nightStepIndex < steps.length - 1) {
        aState.game.nightStepIndex += 1;
        saveAvalonState();
        renderNightPhase(aState.game.config, aState.game);
      }
    });

    dom.btnFinishNight.addEventListener('click', () => {
      if (!aState.game) return;
      stopPauseTimer();
      aState.game.phase = aState.game.goodWins >= 3 ? 'assassin' : 'round';
      saveAvalonState();
      renderAvalonGame();
    });

    // Votação da Equipa
    dom.btnTeamApproved.addEventListener('click', () => {
      if (!aState.game || aState.game.phase !== 'round') return;
      aState.game.rejections = 0;
      aState.game.awaitingMissionOutcome = true;
      saveAvalonState();
      Hub.playTone(523.25, 0.1, 0, 'sine', 0.12);
      renderAvalonGame();
    });

    dom.btnTeamRejected.addEventListener('click', () => {
      if (!aState.game || aState.game.phase !== 'round') return;
      aState.game.rejections += 1;
      if (aState.game.rejections >= 5) {
        finishAvalonVictory('evil', '5 equipas foram rejeitadas seguidas — o Mal vence imediatamente!');
        return;
      }
      saveAvalonState();
      Hub.playTone(330, 0.12, 0, 'triangle', 0.12);
      renderAvalonGame();
      Hub.showToast(`✕ Rejeição ${aState.game.rejections}/5 — passa o Joker (Líder) para a esquerda!`, 'warn');
    });

    // Resultado da Missão
    dom.btnMissionSuccess.addEventListener('click', () => recordMissionOutcome('good'));
    dom.btnMissionFail.addEventListener('click', () => recordMissionOutcome('evil'));
    dom.btnOutcomeCancel.addEventListener('click', () => {
      if (!aState.game) return;
      aState.game.awaitingMissionOutcome = false;
      saveAvalonState();
      renderAvalonGame();
    });

    // Disparo do Assassino
    dom.btnAssassinHit.addEventListener('click', () => {
      finishAvalonVictory('evil', 'O Assassino (K♠) descobriu e eliminou o Merlin (K♥)! O Mal roubou a vitória!');
    });

    dom.btnAssassinMiss.addEventListener('click', () => {
      finishAvalonVictory('good', 'O Bem venceu 3 missões e o Merlin escapou ao Disparo do Assassino!');
    });

    // Vitória
    dom.btnPlayAgain.addEventListener('click', startAvalonSameConfigNewGame);
    dom.btnVictorySetup.addEventListener('click', () => {
      Hub.stopConfetti();
      aState.game = null;
      aState.view = 'setup';
      saveAvalonState();
      switchAvalonScreen('setup');
      renderAvalonSetup();
    });
    dom.btnVictoryHub.addEventListener('click', () => Hub.openHubScreen());

    // Modal de Regras (Avalon)
    dom.btnModalSetup.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      stopPauseTimer();
      switchAvalonScreen('setup');
      renderAvalonSetup();
    });
    dom.btnModalNewGame.addEventListener('click', () => {
      Hub.closeModal(dom.modalRules);
      discardAvalonGameToSetup();
    });
  }

  /* ------------------------------------------------------------------------
     Registo no Hub & Inicialização
     ------------------------------------------------------------------------ */
  function initAvalon() {
    loadAvalonState();
    bindAvalonEvents();

    Hub.registerAvalonController({
      open() {
        if (aState.game && aState.game.active && aState.view === 'game') {
          switchAvalonScreen('game');
          renderAvalonGame();
        } else if (aState.game && aState.game.phase === 'victory' && aState.view === 'victory') {
          switchAvalonScreen('victory');
          renderAvalonVictory();
        } else {
          switchAvalonScreen('setup');
          renderAvalonSetup();
        }
      },
      isGameInProgress: isAvalonInProgress,
      isActivelyPlaying() {
        return isAvalonInProgress() && aState.view === 'game';
      },
      syncRulesModal
    });
  }

  initAvalon();
})();
