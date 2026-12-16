(() => {
  "use strict";

  const STORAGE_KEY = "coin_toss_challenge_v1";
  const POINTS_PER_WIN = 10;
  const FLIP_DURATION_MS = 1550;

  const COIN_DESIGNS = [
    {
      id: "classic",
      name: "Classic Gold & Silver",
      desc: "Bimetallic gold obverse & silver reverse",
      requiredPoints: 0,
      themeClass: "theme-classic",
      swatch: "linear-gradient(135deg, #fbbf24 50%, #cbd5e1 50%)",
      headsAccent: "#5b2504",
      tailsAccent: "#1e293b",
    },
    {
      id: "sterling",
      name: "Sterling Silver",
      desc: "Mirror-polished pure silver mint finish",
      requiredPoints: 50,
      themeClass: "theme-sterling",
      swatch: "linear-gradient(135deg, #ffffff, #94a3b8)",
      headsAccent: "#0f172a",
      tailsAccent: "#0f172a",
    },
    {
      id: "obsidian",
      name: "Royal Obsidian",
      desc: "Matte dark titanium with gold trim",
      requiredPoints: 120,
      themeClass: "theme-obsidian",
      swatch: "linear-gradient(135deg, #1e293b 60%, #fbbf24 40%)",
      headsAccent: "#fbbf24",
      tailsAccent: "#e2e8f0",
    },
    {
      id: "cyber",
      name: "Emerald Cyber",
      desc: "Neon emerald obverse & solar gold reverse",
      requiredPoints: 200,
      themeClass: "theme-cyber",
      swatch: "linear-gradient(135deg, #10b981 55%, #eab308 45%)",
      headsAccent: "#022c22",
      tailsAccent: "#422006",
    },
    {
      id: "crimson",
      name: "Crimson Sovereign",
      desc: "Deep ruby alloy & burnished bronze",
      requiredPoints: 300,
      themeClass: "theme-crimson",
      swatch: "linear-gradient(135deg, #e11d48 55%, #fb923c 45%)",
      headsAccent: "#fff1f2",
      tailsAccent: "#431407",
    },
    {
      id: "astral",
      name: "Astral Platinum",
      desc: "Iridescent cobalt & celestial platinum",
      requiredPoints: 450,
      themeClass: "theme-astral",
      swatch: "linear-gradient(135deg, #6366f1 50%, #0ea5e9 50%)",
      headsAccent: "#eef2ff",
      tailsAccent: "#f0f9ff",
    },
  ];

  const ACHIEVEMENTS = [
    {
      id: "first_win",
      icon: "🪙",
      title: "First Victory",
      desc: "Predict your first coin toss correctly",
      check: (s) => s.wins >= 1,
    },
    {
      id: "streak_3",
      icon: "🔥",
      title: "Hat Trick",
      desc: "Achieve a 3-win streak",
      check: (s) => s.bestStreak >= 3,
    },
    {
      id: "streak_5",
      icon: "⚡",
      title: "Unstoppable",
      desc: "Achieve a 5-win streak",
      check: (s) => s.bestStreak >= 5,
    },
    {
      id: "streak_8",
      icon: "🔮",
      title: "Oracle's Eye",
      desc: "Achieve an 8-win streak",
      check: (s) => s.bestStreak >= 8,
    },
    {
      id: "score_100",
      icon: "💯",
      title: "Century Club",
      desc: "Accumulate 100 total points",
      check: (s) => s.points >= 100,
    },
    {
      id: "score_300",
      icon: "👑",
      title: "High Roller",
      desc: "Accumulate 300 total points",
      check: (s) => s.points >= 300,
    },
    {
      id: "flips_25",
      icon: "🎯",
      title: "Veteran Tosser",
      desc: "Complete 25 total coin flips",
      check: (s) => s.totalFlips >= 25,
    },
    {
      id: "best10_master",
      icon: "🏆",
      title: "Sharp Predictor",
      desc: "Score 7 or more correct in Best of 10",
      check: (s) => s.best10High >= 7,
    },
    {
      id: "daily_hero",
      icon: "📅",
      title: "Daily Challenger",
      desc: "Complete all 10 flips in a Daily Challenge",
      check: (s) => s.dailyCompletions >= 1,
    },
    {
      id: "collector",
      icon: "💎",
      title: "Master Collector",
      desc: "Unlock 3 or more coin designs",
      check: (s) => s.unlockedCoins.length >= 3,
    },
  ];

  const MODE_META = {
    quick: {
      pill: "QUICK PLAY",
      subtitle: "Call Heads or Tails and flip for +10 pts",
    },
    best10: {
      pill: "BEST OF 10",
      subtitle: "Score as many correct calls as possible in 10 flips",
    },
    endless: {
      pill: "ENDLESS MODE",
      subtitle: "Keep flipping non-stop to build your run & streak",
    },
    daily: {
      pill: "DAILY CHALLENGE",
      subtitle: "Complete today's 10-flip challenge",
    },
  };

  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function createDefaultState() {
    return {
      points: 0,
      personalBest: 0,
      wins: 0,
      losses: 0,
      totalFlips: 0,
      currentStreak: 0,
      bestStreak: 0,
      best10High: 0,
      dailyCompletions: 0,
      equippedCoin: "classic",
      unlockedCoins: ["classic"],
      unlockedAchievements: [],
      soundEnabled: true,
      history: [],
      daily: {
        date: getTodayKey(),
        flips: 0,
        wins: 0,
        points: 0,
        completed: false,
      },
    };
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const merged = {
        ...fallback,
        ...parsed,
        unlockedCoins: Array.isArray(parsed.unlockedCoins) && parsed.unlockedCoins.length
          ? parsed.unlockedCoins
          : ["classic"],
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
          ? parsed.unlockedAchievements
          : [],
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 14) : [],
      };
      const today = getTodayKey();
      if (!parsed.daily || parsed.daily.date !== today) {
        merged.daily = {
          date: today,
          flips: 0,
          wins: 0,
          points: 0,
          completed: false,
        };
      } else {
        merged.daily = {
          date: today,
          flips: Number(parsed.daily.flips) || 0,
          wins: Number(parsed.daily.wins) || 0,
          points: Number(parsed.daily.points) || 0,
          completed: Boolean(parsed.daily.completed),
        };
      }
      return merged;
    } catch {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / privacy mode errors gracefully
    }
  }

  // Runtime state
  let state = loadState();
  let currentMode = "quick";
  let selectedChoice = null;
  let isFlipping = false;
  let currentRotationX = 0;

  // Ephemeral mode session trackers
  let best10Session = {
    flips: 0,
    wins: 0,
    points: 0,
    finished: false,
  };

  let endlessSession = {
    flips: 0,
    wins: 0,
    points: 0,
  };

  // DOM References
  const els = {
    arenaCard: document.querySelector(".arena-card"),
    coin3d: document.getElementById("coin-3d"),
    coinTrajectory: document.getElementById("coin-trajectory"),
    coinShadow: document.getElementById("coin-shadow"),
    coinHeads: document.getElementById("coin-face-heads"),
    coinTails: document.getElementById("coin-face-tails"),
    coinEdgeGroup: document.getElementById("coin-edge-group"),
    floatingPoints: document.getElementById("floating-points"),
    resultBanner: document.getElementById("result-banner"),
    resultBadge: document.getElementById("result-badge"),
    resultText: document.getElementById("result-text"),
    btnHeads: document.getElementById("btn-heads"),
    btnTails: document.getElementById("btn-tails"),
    btnFlip: document.getElementById("btn-flip"),
    flipBtnText: document.getElementById("flip-btn-text"),
    btnNewMatch: document.getElementById("btn-new-match"),
    historyPills: document.getElementById("history-pills"),
    modeTabs: Array.from(document.querySelectorAll(".mode-tab")),
    activeModePill: document.getElementById("active-mode-pill"),
    modeSubtitle: document.getElementById("mode-subtitle"),
    roundCounterBox: document.getElementById("round-counter-box"),
    roundLabel: document.getElementById("round-label"),
    roundValue: document.getElementById("round-value"),
    modeProgressTrack: document.getElementById("mode-progress-track"),
    modeProgressFill: document.getElementById("mode-progress-fill"),
    dailyTabStatus: document.getElementById("daily-tab-status"),

    statPoints: document.getElementById("stat-points"),
    statBestScore: document.getElementById("stat-best-score"),
    statWins: document.getElementById("stat-wins"),
    statLosses: document.getElementById("stat-losses"),
    statStreak: document.getElementById("stat-streak"),
    statAccuracy: document.getElementById("stat-accuracy"),
    statBestStreak: document.getElementById("stat-best-streak"),
    statTotalFlips: document.getElementById("stat-total-flips"),
    statBest10High: document.getElementById("stat-best10-high"),
    activeCoinLabel: document.getElementById("active-coin-label"),

    quickCoinGrid: document.getElementById("quick-coin-grid"),
    achCountLabel: document.getElementById("ach-count-label"),
    achPreviewList: document.getElementById("ach-preview-list"),
    armoryBadge: document.getElementById("armory-badge"),

    btnSound: document.getElementById("btn-sound"),
    btnVault: document.getElementById("btn-vault"),
    btnOpenArmoryInline: document.getElementById("btn-open-armory-inline"),
    btnResetStats: document.getElementById("btn-reset-stats"),

    armoryModal: document.getElementById("armory-modal"),
    btnCloseArmory: document.getElementById("btn-close-armory"),
    modalTabs: Array.from(document.querySelectorAll(".modal-tab")),
    modalPanelCoins: document.getElementById("modal-panel-coins"),
    modalPanelAchievements: document.getElementById("modal-panel-achievements"),
    armoryCoinList: document.getElementById("armory-coin-list"),
    armoryAchList: document.getElementById("armory-ach-list"),

    summaryModal: document.getElementById("summary-modal"),
    summaryTitle: document.getElementById("summary-title"),
    summarySubtitle: document.getElementById("summary-subtitle"),
    summaryCorrect: document.getElementById("summary-correct"),
    summaryPoints: document.getElementById("summary-points"),
    summaryAccuracy: document.getElementById("summary-accuracy"),
    summaryRecordNote: document.getElementById("summary-record-note"),
    btnSummaryPrimary: document.getElementById("btn-summary-primary"),
    btnSummaryClose: document.getElementById("btn-summary-close"),

    resetModal: document.getElementById("reset-modal"),
    btnConfirmReset: document.getElementById("btn-confirm-reset"),
    btnCancelReset: document.getElementById("btn-cancel-reset"),

    toastContainer: document.getElementById("toast-container"),
  };

  // Cryptographically Fair 50/50 Random Outcome
  function flipCoinFairly() {
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] < 0x80000000 ? "HEADS" : "TAILS";
    }
    return Math.random() < 0.5 ? "HEADS" : "TAILS";
  }

  // Web Audio API Sound Synthesizer (no external dependencies)
  let audioCtx = null;

  function ensureAudioCtx() {
    if (!state.soundEnabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playFlipSound() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  function playResultSound(isWin) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isWin) {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.065);
        gain.gain.setValueAtTime(0.001, now + idx * 0.065);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.065 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.065);
        osc.stop(now + idx * 0.065 + 0.3);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.22);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  }

  // Build 3D Coin Rim Thickness & Detailed SVG Artwork
  function buildCoinGeometry() {
    els.coinEdgeGroup.innerHTML = "";
    for (let z = -8; z <= 8; z += 2) {
      const slice = document.createElement("div");
      slice.className = "coin-edge-slice";
      slice.style.transform = `translateZ(${z}px)`;
      els.coinEdgeGroup.appendChild(slice);
    }
  }

  function renderCoinArtwork(design) {
    const headsColor = design.headsAccent;
    const tailsColor = design.tailsAccent;

    els.coinHeads.innerHTML = `
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="88" fill="none" stroke="${headsColor}" stroke-width="2.5" stroke-dasharray="4 4" opacity="0.75"/>
        <circle cx="100" cy="100" r="76" fill="none" stroke="${headsColor}" stroke-width="2" opacity="0.5"/>
        <!-- Crown / Sovereign Emblem -->
        <path d="M56 112 L48 72 L76 90 L100 54 L124 90 L152 72 L144 112 Z" fill="${headsColor}" opacity="0.92"/>
        <rect x="55" y="116" width="90" height="11" rx="4" fill="${headsColor}" opacity="0.92"/>
        <circle cx="48" cy="67" r="5" fill="${headsColor}"/>
        <circle cx="100" cy="49" r="6" fill="${headsColor}"/>
        <circle cx="152" cy="67" r="5" fill="${headsColor}"/>
        <text x="100" y="156" text-anchor="middle" font-family="Orbitron, sans-serif" font-weight="900" font-size="20" letter-spacing="3" fill="${headsColor}">HEADS</text>
        <text x="100" y="34" text-anchor="middle" font-family="Orbitron, sans-serif" font-weight="700" font-size="10" letter-spacing="2.5" fill="${headsColor}" opacity="0.8">SOVEREIGN</text>
      </svg>
    `;

    els.coinTails.innerHTML = `
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="88" fill="none" stroke="${tailsColor}" stroke-width="2.5" stroke-dasharray="6 3" opacity="0.75"/>
        <circle cx="100" cy="100" r="75" fill="none" stroke="${tailsColor}" stroke-width="2" opacity="0.45"/>
        <!-- Starburst Shield Crest -->
        <polygon points="100,48 112,80 146,80 119,100 129,132 100,113 71,132 81,100 54,80 88,80" fill="${tailsColor}" opacity="0.9"/>
        <circle cx="100" cy="94" r="13" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/>
        <path d="M58 138 Q100 162 142 138" fill="none" stroke="${tailsColor}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
        <text x="100" y="164" text-anchor="middle" font-family="Orbitron, sans-serif" font-weight="900" font-size="20" letter-spacing="3" fill="${tailsColor}">TAILS</text>
        <text x="100" y="34" text-anchor="middle" font-family="Orbitron, sans-serif" font-weight="700" font-size="10" letter-spacing="2.5" fill="${tailsColor}" opacity="0.8">REVERSE</text>
      </svg>
    `;
  }

  function applyEquippedCoin() {
    const design = COIN_DESIGNS.find((c) => c.id === state.equippedCoin) || COIN_DESIGNS[0];
    COIN_DESIGNS.forEach((c) => els.coin3d.classList.remove(c.themeClass));
    els.coin3d.classList.add(design.themeClass);
    els.activeCoinLabel.textContent = design.name;
    renderCoinArtwork(design);
  }

  function showToast(icon, title, body) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <div class="toast-icon" aria-hidden="true">${icon}</div>
      <div>
        <div class="toast-title">${title}</div>
        <div class="toast-body">${body}</div>
      </div>
    `;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(16px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  }

  function checkAchievements() {
    let unlockedAny = false;
    ACHIEVEMENTS.forEach((ach) => {
      if (!state.unlockedAchievements.includes(ach.id) && ach.check(state)) {
        state.unlockedAchievements.push(ach.id);
        unlockedAny = true;
        showToast(ach.icon, `Achievement Unlocked: ${ach.title}`, ach.desc);
      }
    });
    if (unlockedAny) {
      saveState();
    }
  }

  function getReadyToUnlockCount() {
    return COIN_DESIGNS.filter(
      (c) => !state.unlockedCoins.includes(c.id) && state.points >= c.requiredPoints
    ).length;
  }

  function handleCoinCardAction(coinId) {
    if (isFlipping) return;
    const coin = COIN_DESIGNS.find((c) => c.id === coinId);
    if (!coin) return;

    const isUnlocked = state.unlockedCoins.includes(coin.id);
    if (isUnlocked) {
      state.equippedCoin = coin.id;
      saveState();
      applyEquippedCoin();
      renderProgression();
      return;
    }

    if (state.points >= coin.requiredPoints) {
      state.unlockedCoins.push(coin.id);
      state.equippedCoin = coin.id;
      showToast("✨", `Coin Unlocked: ${coin.name}`, "Equipped and ready to flip!");
      checkAchievements();
      saveState();
      applyEquippedCoin();
      renderProgression();
    } else {
      const needed = coin.requiredPoints - state.points;
      showToast("🔒", `${coin.name} Locked`, `Earn ${needed} more points to unlock.`);
    }
  }

  function selectChoice(choice) {
    if (isFlipping) return;
    selectedChoice = choice;
    els.btnHeads.classList.toggle("selected", choice === "HEADS");
    els.btnTails.classList.toggle("selected", choice === "TAILS");
    els.btnHeads.setAttribute("aria-pressed", String(choice === "HEADS"));
    els.btnTails.setAttribute("aria-pressed", String(choice === "TAILS"));
    updateControlsState();
  }

  function updateControlsState() {
    const dailyBlocked = currentMode === "daily" && state.daily.completed;
    const best10Finished = currentMode === "best10" && best10Session.finished;
    const modeBlocked = dailyBlocked || best10Finished;

    els.btnHeads.disabled = isFlipping || modeBlocked;
    els.btnTails.disabled = isFlipping || modeBlocked;

    els.modeTabs.forEach((tab) => {
      tab.disabled = isFlipping;
    });

    if (isFlipping) {
      els.btnFlip.disabled = true;
      els.flipBtnText.textContent = "FLIPPING...";
    } else if (dailyBlocked) {
      els.btnFlip.disabled = true;
      els.flipBtnText.textContent = "DAILY COMPLETE";
    } else if (best10Finished) {
      els.btnFlip.disabled = true;
      els.flipBtnText.textContent = "MATCH COMPLETE";
    } else if (!selectedChoice) {
      els.btnFlip.disabled = true;
      els.flipBtnText.textContent = "SELECT HEADS OR TAILS";
    } else {
      els.btnFlip.disabled = false;
      els.flipBtnText.textContent = "FLIP COIN";
    }

    if (currentMode === "best10" && best10Session.finished) {
      els.btnNewMatch.classList.remove("hidden");
      els.btnNewMatch.textContent = "New Match";
    } else if (currentMode === "endless" && endlessSession.flips > 0) {
      els.btnNewMatch.classList.remove("hidden");
      els.btnNewMatch.textContent = "Reset Run";
    } else {
      els.btnNewMatch.classList.add("hidden");
    }
    els.btnNewMatch.disabled = isFlipping;
  }

  function setBanner(type, badge, text) {
    els.resultBanner.className = `result-banner ${type}`;
    els.resultBadge.textContent = badge;
    els.resultText.textContent = text;
  }

  function setArenaGlow(type) {
    els.arenaCard.classList.remove("glow-win", "glow-loss");
    if (type === "win") els.arenaCard.classList.add("glow-win");
    if (type === "loss") els.arenaCard.classList.add("glow-loss");
  }

  function triggerFloatingPoints() {
    els.floatingPoints.classList.remove("show");
    void els.floatingPoints.offsetWidth;
    els.floatingPoints.classList.add("show");
  }

  function switchMode(mode) {
    if (isFlipping || !MODE_META[mode]) return;
    currentMode = mode;

    els.modeTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.mode === mode);
    });

    setArenaGlow("none");
    if (mode === "daily" && state.daily.completed) {
      setBanner(
        "win",
        "DAILY DONE",
        `Today's challenge complete: ${state.daily.wins}/10 correct (+${state.daily.points} pts). Come back tomorrow or play another mode!`
      );
    } else if (mode === "best10" && best10Session.finished) {
      setBanner(
        "neutral",
        "FINISHED",
        `Best of 10 finished (${best10Session.wins}/10). Click New Match to play again.`
      );
    } else {
      setBanner("neutral", "READY", "Choose Heads or Tails and click Flip Coin");
    }

    renderModeHeader();
    updateControlsState();
  }

  function resetBest10Match() {
    if (isFlipping) return;
    best10Session = { flips: 0, wins: 0, points: 0, finished: false };
    setArenaGlow("none");
    setBanner("neutral", "NEW MATCH", "Best of 10 reset — call Heads or Tails!");
    renderModeHeader();
    updateControlsState();
  }

  function resetEndlessRun() {
    if (isFlipping) return;
    endlessSession = { flips: 0, wins: 0, points: 0 };
    setArenaGlow("none");
    setBanner("neutral", "RUN RESET", "Fresh Endless run started — call Heads or Tails!");
    renderModeHeader();
    updateControlsState();
  }

  function openSummaryModal({ title, subtitle, correctText, pointsText, accuracyText, isNewRecord, primaryLabel, onPrimary }) {
    els.summaryTitle.textContent = title;
    els.summarySubtitle.textContent = subtitle;
    els.summaryCorrect.textContent = correctText;
    els.summaryPoints.textContent = pointsText;
    els.summaryAccuracy.textContent = accuracyText;
    els.summaryRecordNote.classList.toggle("hidden", !isNewRecord);
    els.btnSummaryPrimary.textContent = primaryLabel;
    els.btnSummaryPrimary.onclick = () => {
      els.summaryModal.classList.add("hidden");
      onPrimary();
    };
    els.summaryModal.classList.remove("hidden");
  }

  // Core Flip Execution
  function executeFlip() {
    if (isFlipping || !selectedChoice) return;
    if (currentMode === "daily" && state.daily.completed) return;
    if (currentMode === "best10" && best10Session.finished) return;

    const prediction = selectedChoice;
    const outcome = flipCoinFairly();
    const isWin = prediction === outcome;

    isFlipping = true;
    setArenaGlow("none");
    setBanner("flipping", "IN AIR", `Predicted ${prediction} — spinning...`);
    updateControlsState();
    playFlipSound();

    // Calculate cumulative rotation so coin spins smoothly forward >= 5 full turns
    const targetMod = outcome === "HEADS" ? 0 : 180;
    const currentMod = ((currentRotationX % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta <= 0) delta += 360;
    const extraTurns = 6 * 360;
    currentRotationX += extraTurns + delta;

    // Trigger 3D toss trajectory & shadow animation
    els.coinTrajectory.classList.remove("airborne");
    els.coinShadow.classList.remove("airborne");
    void els.coinTrajectory.offsetWidth;
    els.coinTrajectory.classList.add("airborne");
    els.coinShadow.classList.add("airborne");

    els.coin3d.classList.add("flipping");
    els.coin3d.style.transform = `rotateX(${currentRotationX}deg)`;

    setTimeout(() => {
      isFlipping = false;
      els.coin3d.classList.remove("flipping");
      els.coinTrajectory.classList.remove("airborne");
      els.coinShadow.classList.remove("airborne");

      const pointsAwarded = isWin ? POINTS_PER_WIN : 0;

      // Update global statistics
      state.totalFlips += 1;
      state.points += pointsAwarded;
      if (state.points > state.personalBest) {
        state.personalBest = state.points;
      }

      if (isWin) {
        state.wins += 1;
        state.currentStreak += 1;
        if (state.currentStreak > state.bestStreak) {
          state.bestStreak = state.currentStreak;
        }
      } else {
        state.losses += 1;
        state.currentStreak = 0;
      }

      state.history.unshift({
        outcome,
        prediction,
        win: isWin,
      });
      if (state.history.length > 14) {
        state.history.length = 14;
      }

      // Result Visuals & Audio
      playResultSound(isWin);
      if (isWin) {
        setArenaGlow("win");
        setBanner("win", "WIN +10", `Landed on ${outcome}! You predicted ${prediction} (+10 pts)`);
        triggerFloatingPoints();
      } else {
        setArenaGlow("loss");
        setBanner("loss", "MISSED", `Landed on ${outcome}. You predicted ${prediction} (0 pts)`);
      }

      // Mode-specific progression
      if (currentMode === "best10") {
        best10Session.flips += 1;
        if (isWin) {
          best10Session.wins += 1;
          best10Session.points += POINTS_PER_WIN;
        }
        if (best10Session.flips >= 10) {
          best10Session.finished = true;
          const isNewBest10 = best10Session.wins > state.best10High;
          if (isNewBest10) {
            state.best10High = best10Session.wins;
          }
          const acc = Math.round((best10Session.wins / 10) * 100);
          openSummaryModal({
            title: "Best of 10 Complete!",
            subtitle: "10-Flip Prediction Challenge",
            correctText: `${best10Session.wins} / 10`,
            pointsText: `+${best10Session.points}`,
            accuracyText: `${acc}%`,
            isNewRecord: isNewBest10,
            primaryLabel: "Play Again",
            onPrimary: resetBest10Match,
          });
        }
      } else if (currentMode === "endless") {
        endlessSession.flips += 1;
        if (isWin) {
          endlessSession.wins += 1;
          endlessSession.points += POINTS_PER_WIN;
        }
      } else if (currentMode === "daily") {
        // Ensure daily rollover if midnight passed while tab stayed open
        const today = getTodayKey();
        if (state.daily.date !== today) {
          state.daily = { date: today, flips: 0, wins: 0, points: 0, completed: false };
        }
        state.daily.flips += 1;
        if (isWin) {
          state.daily.wins += 1;
          state.daily.points += POINTS_PER_WIN;
        }
        if (state.daily.flips >= 10) {
          state.daily.completed = true;
          state.dailyCompletions += 1;
          const acc = Math.round((state.daily.wins / 10) * 100);
          openSummaryModal({
            title: "Daily Challenge Complete!",
            subtitle: `Completed for ${today}`,
            correctText: `${state.daily.wins} / 10`,
            pointsText: `+${state.daily.points}`,
            accuracyText: `${acc}%`,
            isNewRecord: false,
            primaryLabel: "Switch to Endless",
            onPrimary: () => switchMode("endless"),
          });
        }
      }

      // Check coin unlocks notification & achievements
      const newlyReady = getReadyToUnlockCount();
      if (newlyReady > 0 && isWin) {
        // Let badge pulse without spamming toast every flip
      }
      checkAchievements();
      saveState();
      renderAll();
    }, FLIP_DURATION_MS);
  }

  // Rendering Functions
  function renderModeHeader() {
    const meta = MODE_META[currentMode];
    els.activeModePill.textContent = meta.pill;
    els.modeSubtitle.textContent = meta.subtitle;

    if (currentMode === "best10") {
      els.roundCounterBox.classList.remove("hidden");
      els.roundLabel.textContent = "MATCH";
      els.roundValue.textContent = `${best10Session.flips} / 10`;
      els.modeProgressTrack.classList.remove("hidden");
      els.modeProgressFill.style.width = `${(best10Session.flips / 10) * 100}%`;
    } else if (currentMode === "daily") {
      els.roundCounterBox.classList.remove("hidden");
      els.roundLabel.textContent = "TODAY";
      els.roundValue.textContent = `${state.daily.flips} / 10`;
      els.modeProgressTrack.classList.remove("hidden");
      els.modeProgressFill.style.width = `${(state.daily.flips / 10) * 100}%`;
    } else if (currentMode === "endless") {
      els.roundCounterBox.classList.remove("hidden");
      els.roundLabel.textContent = "RUN";
      els.roundValue.textContent = `${endlessSession.wins}W / ${endlessSession.flips}F`;
      els.modeProgressTrack.classList.add("hidden");
    } else {
      els.roundCounterBox.classList.add("hidden");
      els.modeProgressTrack.classList.add("hidden");
    }

    els.dailyTabStatus.textContent = state.daily.completed
      ? `Done (${state.daily.wins}/10)`
      : `${state.daily.flips}/10 today`;
  }

  function renderScoreboard() {
    const accuracy = state.totalFlips > 0
      ? Math.round((state.wins / state.totalFlips) * 100)
      : 0;

    els.statPoints.textContent = state.points.toLocaleString();
    els.statBestScore.textContent = state.personalBest.toLocaleString();
    els.statWins.textContent = state.wins.toLocaleString();
    els.statLosses.textContent = state.losses.toLocaleString();
    els.statStreak.textContent = state.currentStreak.toLocaleString();
    els.statAccuracy.textContent = `${accuracy}%`;
    els.statBestStreak.textContent = state.bestStreak.toLocaleString();
    els.statTotalFlips.textContent = state.totalFlips.toLocaleString();
    els.statBest10High.textContent = `${state.best10High}/10`;
  }

  function renderHistory() {
    if (!state.history.length) {
      els.historyPills.innerHTML = `<span class="history-empty">No flips yet</span>`;
      return;
    }
    els.historyPills.innerHTML = state.history
      .map((item) => {
        const cls = item.win ? "win" : "loss";
        const letter = item.outcome === "HEADS" ? "H" : "T";
        const tip = `Result: ${item.outcome} | Call: ${item.prediction} (${item.win ? "Win" : "Loss"})`;
        return `<span class="history-pill ${cls}" title="${tip}">${letter}</span>`;
      })
      .join("");
  }

  function renderProgression() {
    const readyCount = getReadyToUnlockCount();
    if (readyCount > 0) {
      els.armoryBadge.textContent = String(readyCount);
      els.armoryBadge.classList.remove("hidden");
    } else {
      els.armoryBadge.classList.add("hidden");
    }

    // Quick Coin Selector Grid (all 6 coins)
    els.quickCoinGrid.innerHTML = COIN_DESIGNS.map((coin) => {
      const unlocked = state.unlockedCoins.includes(coin.id);
      const equipped = state.equippedCoin === coin.id;
      const canUnlock = !unlocked && state.points >= coin.requiredPoints;

      let stateClass = "locked";
      let statusLabel = `${coin.requiredPoints} pts`;
      if (equipped) {
        stateClass = "equipped";
        statusLabel = "Equipped";
      } else if (unlocked) {
        stateClass = "unlocked";
        statusLabel = "Equip";
      } else if (canUnlock) {
        stateClass = "ready-unlock";
        statusLabel = "Unlock!";
      }

      return `
        <button class="quick-coin-item ${stateClass}" data-coin-id="${coin.id}" type="button" title="${coin.desc}">
          <span class="coin-swatch" style="background: ${coin.swatch}"></span>
          <span class="quick-coin-name">${coin.name}</span>
          <span class="quick-coin-status">${statusLabel}</span>
        </button>
      `;
    }).join("");

    // Armory Coin List
    els.armoryCoinList.innerHTML = COIN_DESIGNS.map((coin) => {
      const unlocked = state.unlockedCoins.includes(coin.id);
      const equipped = state.equippedCoin === coin.id;
      const canUnlock = !unlocked && state.points >= coin.requiredPoints;

      let btnClass = "locked";
      let btnLabel = `Need ${coin.requiredPoints} pts`;
      let disabledAttr = "disabled";
      if (equipped) {
        btnClass = "equipped";
        btnLabel = "Equipped";
        disabledAttr = "";
      } else if (unlocked) {
        btnClass = "equip";
        btnLabel = "Equip";
        disabledAttr = "";
      } else if (canUnlock) {
        btnClass = "unlock";
        btnLabel = `Unlock (${coin.requiredPoints} pts)`;
        disabledAttr = "";
      }

      return `
        <div class="armory-item">
          <span class="coin-swatch" style="background: ${coin.swatch}"></span>
          <div class="armory-item-info">
            <div class="armory-item-title">${coin.name}</div>
            <div class="armory-item-desc">${coin.desc}</div>
          </div>
          <button class="armory-btn ${btnClass}" data-coin-id="${coin.id}" type="button" ${disabledAttr}>${btnLabel}</button>
        </div>
      `;
    }).join("");

    // Achievements Preview (top 3: prioritize unlocked or next closest)
    const unlockedCount = state.unlockedAchievements.length;
    els.achCountLabel.textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;

    const previewItems = [...ACHIEVEMENTS]
      .sort((a, b) => {
        const au = state.unlockedAchievements.includes(a.id) ? 1 : 0;
        const bu = state.unlockedAchievements.includes(b.id) ? 1 : 0;
        return bu - au;
      })
      .slice(0, 3);

    const renderAchRow = (ach) => {
      const isDone = state.unlockedAchievements.includes(ach.id);
      return `
        <div class="ach-row ${isDone ? "unlocked" : ""}">
          <span class="ach-icon" aria-hidden="true">${ach.icon}</span>
          <div class="ach-info">
            <div class="ach-title">${ach.title}</div>
            <div class="ach-desc">${ach.desc}</div>
          </div>
          <span class="ach-state">${isDone ? "UNLOCKED" : "LOCKED"}</span>
        </div>
      `;
    };

    els.achPreviewList.innerHTML = previewItems.map(renderAchRow).join("");
    els.armoryAchList.innerHTML = ACHIEVEMENTS.map(renderAchRow).join("");
  }

  function renderSoundButton() {
    els.btnSound.classList.toggle("muted", !state.soundEnabled);
    els.btnSound.title = state.soundEnabled ? "Sound On" : "Sound Muted";
    const label = els.btnSound.querySelector(".btn-label");
    if (label) label.textContent = state.soundEnabled ? "Sound" : "Muted";
  }

  function renderAll() {
    renderModeHeader();
    renderScoreboard();
    renderHistory();
    renderProgression();
    renderSoundButton();
    updateControlsState();
  }

  // Armory & Modals
  function openArmory(tabName = "coins") {
    els.modalTabs.forEach((t) => {
      t.classList.toggle("active", t.dataset.modalTab === tabName);
    });
    els.modalPanelCoins.classList.toggle("hidden", tabName !== "coins");
    els.modalPanelAchievements.classList.toggle("hidden", tabName !== "achievements");
    els.armoryModal.classList.remove("hidden");
  }

  function closeArmory() {
    els.armoryModal.classList.add("hidden");
  }

  function resetAllProgress() {
    if (isFlipping) return;
    state = createDefaultState();
    selectedChoice = null;
    best10Session = { flips: 0, wins: 0, points: 0, finished: false };
    endlessSession = { flips: 0, wins: 0, points: 0 };
    saveState();
    selectChoice(null);
    applyEquippedCoin();
    setArenaGlow("none");
    setBanner("neutral", "RESET", "Progress cleared. Select Heads or Tails to start!");
    renderAll();
    els.resetModal.classList.add("hidden");
    showToast("🔄", "Progress Reset", "All stats, coins, and achievements cleared.");
  }

  // Event Wiring
  function bindEvents() {
    els.btnHeads.addEventListener("click", () => selectChoice("HEADS"));
    els.btnTails.addEventListener("click", () => selectChoice("TAILS"));
    els.btnFlip.addEventListener("click", executeFlip);

    els.btnNewMatch.addEventListener("click", () => {
      if (currentMode === "best10") resetBest10Match();
      else if (currentMode === "endless") resetEndlessRun();
    });

    els.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => switchMode(tab.dataset.mode));
    });

    els.quickCoinGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-coin-id]");
      if (btn) handleCoinCardAction(btn.dataset.coinId);
    });

    els.armoryCoinList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-coin-id]");
      if (btn) handleCoinCardAction(btn.dataset.coinId);
    });

    els.btnSound.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      saveState();
      renderSoundButton();
    });

    els.btnVault.addEventListener("click", () => openArmory("coins"));
    els.btnOpenArmoryInline.addEventListener("click", () => openArmory("achievements"));
    els.btnCloseArmory.addEventListener("click", closeArmory);
    els.armoryModal.addEventListener("click", (e) => {
      if (e.target === els.armoryModal) closeArmory();
    });

    els.modalTabs.forEach((tab) => {
      tab.addEventListener("click", () => openArmory(tab.dataset.modalTab));
    });

    els.btnSummaryClose.addEventListener("click", () => {
      els.summaryModal.classList.add("hidden");
    });
    els.summaryModal.addEventListener("click", (e) => {
      if (e.target === els.summaryModal) els.summaryModal.classList.add("hidden");
    });

    els.btnResetStats.addEventListener("click", () => {
      if (!isFlipping) els.resetModal.classList.remove("hidden");
    });
    els.btnCancelReset.addEventListener("click", () => {
      els.resetModal.classList.add("hidden");
    });
    els.btnConfirmReset.addEventListener("click", resetAllProgress);
    els.resetModal.addEventListener("click", (e) => {
      if (e.target === els.resetModal) els.resetModal.classList.add("hidden");
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      const modalOpen =
        !els.armoryModal.classList.contains("hidden") ||
        !els.summaryModal.classList.contains("hidden") ||
        !els.resetModal.classList.contains("hidden");

      if (e.key === "Escape") {
        closeArmory();
        els.summaryModal.classList.add("hidden");
        els.resetModal.classList.add("hidden");
        return;
      }

      if (modalOpen || isFlipping) return;

      const key = e.key.toLowerCase();
      if (key === "h") {
        selectChoice("HEADS");
      } else if (key === "t") {
        selectChoice("TAILS");
      } else if (key === " " || key === "enter") {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
        if (!els.btnFlip.disabled) {
          e.preventDefault();
          executeFlip();
        }
      }
    });
  }

  // Initialization
  function init() {
    buildCoinGeometry();
    applyEquippedCoin();
    bindEvents();
    renderAll();
  }

  init();
})();
