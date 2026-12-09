(function () {
  'use strict';

  const Logic = window.DiceGachaLogic;
  const STORAGE_KEY = 'twin_dice_gacha_v1';

  const PIP_LAYOUTS = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [1, 2, 6, 7],
    5: [1, 2, 4, 6, 7],
    6: [1, 2, 3, 5, 6, 7]
  };

  const FACE_ANGLES = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: -90 },
    3: { x: -90, y: 0 },
    4: { x: 90, y: 0 },
    5: { x: 0, y: 90 },
    6: { x: 0, y: 180 }
  };

  const els = {
    arena: document.getElementById('dice-arena'),
    hudCoins: document.getElementById('hud-coins'),
    hudScore: document.getElementById('hud-score'),
    hudRolls: document.getElementById('hud-rolls'),
    btnPityToggle: document.getElementById('btn-pity-toggle'),
    btnSoundToggle: document.getElementById('btn-sound-toggle'),
    btnReset: document.getElementById('btn-reset'),
    pityBadge: document.getElementById('pity-badge'),
    pityBarFill: document.getElementById('pity-bar-fill'),
    die1: document.getElementById('die-1'),
    die2: document.getElementById('die-2'),
    die1Val: document.getElementById('die-1-val'),
    die2Val: document.getElementById('die-2-val'),
    sumBadge: document.getElementById('sum-badge'),
    doubleBadge: document.getElementById('double-badge'),
    resultCard: document.getElementById('result-card'),
    batchTray: document.getElementById('batch-tray'),
    batchSummaryTitle: document.getElementById('batch-summary-title'),
    batchSummaryReward: document.getElementById('batch-summary-reward'),
    batchGrid: document.getElementById('batch-grid'),
    btnRoll1: document.getElementById('btn-roll-1'),
    btnRoll5: document.getElementById('btn-roll-5'),
    btnRoll10: document.getElementById('btn-roll-10'),
    btnGrant: document.getElementById('btn-grant'),
    statusHint: document.getElementById('status-hint'),
    tierProbList: document.getElementById('tier-prob-list'),
    matrixGrid: document.getElementById('matrix-grid'),
    sumChart: document.getElementById('sum-chart'),
    dexProgressPill: document.getElementById('dex-progress-pill'),
    relicDexCount: document.getElementById('relic-dex-count'),
    relicDexBar: document.getElementById('relic-dex-bar'),
    pairDexCount: document.getElementById('pair-dex-count'),
    pairDexBar: document.getElementById('pair-dex-bar'),
    dexFilters: document.getElementById('dex-filters'),
    relicGrid: document.getElementById('relic-grid'),
    pairGrid: document.getElementById('pair-grid'),
    historyCountLabel: document.getElementById('history-count-label'),
    historyList: document.getElementById('history-list')
  };

  let state = loadState();
  let isRolling = false;
  let activeTierFilter = 'ALL';
  let lastHitCell = null;
  let resetConfirmTimer = null;
  let audioCtx = null;

  const cubeAngles = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: 0 }
  };

  function loadState() {
    const base = Logic.createInitialState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
        score: typeof parsed.score === 'number' ? parsed.score : base.score,
        totalRolls: typeof parsed.totalRolls === 'number' ? parsed.totalRolls : base.totalRolls,
        pityEnabled: typeof parsed.pityEnabled === 'boolean' ? parsed.pityEnabled : base.pityEnabled,
        pityCounter: typeof parsed.pityCounter === 'number' ? parsed.pityCounter : base.pityCounter,
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : base.soundEnabled,
        tierCounts: Object.assign({}, base.tierCounts, parsed.tierCounts || {}),
        sumCounts: Object.assign({}, base.sumCounts, parsed.sumCounts || {}),
        matrixCounts: Object.assign({}, base.matrixCounts, parsed.matrixCounts || {}),
        inventory: parsed.inventory || {},
        unlockedPairs: parsed.unlockedPairs || {},
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    } catch (err) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignore storage quota errors
    }
  }

  function ensureAudioContext() {
    if (!state.soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, gainVal, delaySec) {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playDiceClack(fast) {
    if (!state.soundEnabled) return;
    const ticks = fast ? 3 : 5;
    for (let i = 0; i < ticks; i++) {
      playTone(180 + Math.random() * 140, 0.055, 'triangle', 0.06, i * (fast ? 0.08 : 0.13));
    }
  }

  function playTierFanfare(tierId) {
    if (!state.soundEnabled) return;
    if (tierId === 'UR') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, idx) {
        playTone(f, 0.35, 'triangle', 0.1, idx * 0.07);
      });
    } else if (tierId === 'SSR') {
      [440, 554.37, 659.25, 880].forEach(function (f, idx) {
        playTone(f, 0.28, 'triangle', 0.09, idx * 0.075);
      });
    } else if (tierId === 'SR') {
      [392, 493.88, 587.33].forEach(function (f, idx) {
        playTone(f, 0.22, 'sine', 0.08, idx * 0.07);
      });
    } else if (tierId === 'R') {
      playTone(440, 0.15, 'sine', 0.06, 0);
      playTone(554.37, 0.18, 'sine', 0.06, 0.08);
    } else {
      playTone(329.63, 0.14, 'sine', 0.05, 0);
    }
  }

  function buildDiceFaces() {
    [els.die1, els.die2].forEach(function (cubeEl) {
      const faces = cubeEl.querySelectorAll('.face');
      faces.forEach(function (faceEl) {
        const pipCount = Number(faceEl.getAttribute('data-pips'));
        faceEl.innerHTML = '';
        PIP_LAYOUTS[pipCount].forEach(function (pos) {
          const pip = document.createElement('span');
          pip.className = 'pip pip-pos-' + pos;
          faceEl.appendChild(pip);
        });
      });
    });
  }

  function spinCubeTo(dieIndex, cubeEl, faceValue, fast) {
    const target = FACE_ANGLES[faceValue];
    const current = cubeAngles[dieIndex];
    const spins = fast ? 360 : 720;

    const deltaX = (((target.x - current.x) % 360) + 360) % 360;
    const deltaY = (((target.y - current.y) % 360) + 360) % 360;

    current.x += spins + deltaX;
    current.y += spins + deltaY;

    cubeEl.classList.toggle('fast-roll', Boolean(fast));
    cubeEl.style.transform = 'rotateX(' + current.x + 'deg) rotateY(' + current.y + 'deg)';
  }

  function renderHud() {
    els.hudCoins.textContent = state.coins.toLocaleString('ko-KR') + ' G';
    els.hudScore.textContent = state.score.toLocaleString('ko-KR') + ' PTS';
    els.hudRolls.textContent = state.totalRolls.toLocaleString('ko-KR') + '회';

    els.btnPityToggle.classList.toggle('active', state.pityEnabled);
    els.btnPityToggle.textContent = state.pityEnabled ? '✨ 천장 모드: ON' : '🎲 순수 확률 모드';

    els.btnSoundToggle.classList.toggle('active', state.soundEnabled);
    els.btnSoundToggle.textContent = state.soundEnabled ? '🔊 사운드 ON' : '🔇 사운드 OFF';

    if (state.pityEnabled) {
      els.pityBadge.classList.remove('pure-mode');
      els.pityBadge.innerHTML = '천장 게이지 <strong>' + state.pityCounter + '</strong> / ' + Logic.PITY_THRESHOLD;
      els.pityBarFill.style.width = ((state.pityCounter / Logic.PITY_THRESHOLD) * 100) + '%';
    } else {
      els.pityBadge.classList.add('pure-mode');
      els.pityBadge.textContent = '순수 확률 모드 (1/36 독립 시행)';
      els.pityBarFill.style.width = '0%';
    }

    els.btnRoll1.disabled = isRolling || state.coins < Logic.ROLL_COSTS[1];
    els.btnRoll5.disabled = isRolling || state.coins < Logic.ROLL_COSTS[5];
    els.btnRoll10.disabled = isRolling || state.coins < Logic.ROLL_COSTS[10];

    const isLowCoins = state.coins < Logic.ROLL_COSTS[1];
    els.btnGrant.classList.toggle('urgent', isLowCoins);
    if (isLowCoins) {
      els.statusHint.textContent = '⚠️ 코인이 부족합니다! 오른쪽 긴급 지원금(+500 G)을 받아 계속 굴려보세요.';
    } else {
      els.statusHint.textContent = '💡 1+1, 6+6은 최고 등급 UR! 합 7은 럭키 세븐 SR입니다.';
    }
  }

  function renderDiceMeta(d1, d2, tierId) {
    els.die1Val.textContent = d1;
    els.die2Val.textContent = d2;
    els.sumBadge.textContent = '합계 ' + (d1 + d2);
    els.doubleBadge.classList.toggle('hidden', d1 !== d2);

    els.arena.classList.remove('flash-UR', 'flash-SSR', 'flash-SR');
    if (tierId === 'UR' || tierId === 'SSR' || tierId === 'SR') {
      els.arena.classList.add('flash-' + tierId);
    }
  }

  function renderMainResult(entry) {
    const tier = Logic.TIERS[entry.tierId];
    const item = Logic.ITEMS.find(function (it) { return it.id === entry.itemId; });

    els.resultCard.className = 'result-card tier-' + entry.tierId;

    const tags = [
      '<span class="tier-tag ' + entry.tierId + '">' + tier.label + '</span>'
    ];
    if (entry.isNewItem) {
      tags.push('<span class="tag-new">NEW 유물! +' + Logic.NEW_ITEM_BONUS + 'G</span>');
    }
    if (entry.isNewPair) {
      tags.push('<span class="tag-new">NEW 조합! +' + Logic.NEW_PAIR_BONUS + 'G</span>');
    }
    if (entry.wasPity) {
      tags.push('<span class="tag-pity">✨ 천장 발동</span>');
    }

    const totalGain = entry.coinReward + entry.bonusCoins;

    els.resultCard.innerHTML =
      '<div class="result-showcase">' +
        '<div class="result-icon-box">' + entry.itemIcon + '</div>' +
        '<div class="result-info">' +
          '<div class="result-badges">' + tags.join('') + '</div>' +
          '<div class="result-name">' + entry.itemName + '</div>' +
          '<div class="result-desc">' + (item ? item.desc : '') + ' (' + entry.d1 + ' + ' + entry.d2 + ' = ' + entry.sum + ')</div>' +
        '</div>' +
        '<div class="result-rewards">' +
          '<span class="reward-gold">+' + totalGain.toLocaleString('ko-KR') + ' G</span>' +
          '<span class="reward-bonus">+' + tier.scoreReward + ' PTS</span>' +
        '</div>' +
      '</div>';
  }

  function renderBatchTray(batch) {
    if (batch.results.length <= 1) {
      els.batchTray.classList.add('hidden');
      return;
    }

    els.batchTray.classList.remove('hidden');
    els.batchSummaryTitle.textContent = batch.results.length + '연 뽑기 전체 결과';
    const totalCoins = batch.totalCoinReward + batch.totalBonusCoins;
    els.batchSummaryReward.textContent =
      '총 +' + totalCoins.toLocaleString('ko-KR') + ' G / +' + batch.totalScoreReward.toLocaleString('ko-KR') + ' PTS';

    els.batchGrid.innerHTML = '';
    batch.results.forEach(function (res, idx) {
      const card = document.createElement('div');
      card.className = 'batch-card ' + res.tierId;
      card.style.animationDelay = (idx * 45) + 'ms';
      card.innerHTML =
        '<span class="tier-tag ' + res.tierId + '">' + res.tierId + '</span>' +
        '<span class="b-icon">' + res.itemIcon + '</span>' +
        '<span class="b-name" title="' + res.itemName + '">' + res.itemName + '</span>' +
        '<span class="b-dice">[' + res.d1 + '+' + res.d2 + '] ' + (res.isNewItem ? 'NEW' : '+' + (res.coinReward + res.bonusCoins) + 'G') + '</span>';
      els.batchGrid.appendChild(card);
    });
  }

  function renderTierProbTable() {
    els.tierProbList.innerHTML = '';
    Logic.TIER_ORDER.forEach(function (tierId) {
      const tier = Logic.TIERS[tierId];
      const count = state.tierCounts[tierId] || 0;
      const actualPct = state.totalRolls > 0 ? ((count / state.totalRolls) * 100).toFixed(2) : '0.00';

      const row = document.createElement('div');
      row.className = 'tier-prob-row';
      row.innerHTML =
        '<span class="tier-tag ' + tierId + '">' + tier.label + '</span>' +
        '<div class="tier-prob-rule">' + tier.ruleText + ' · <strong>+' + tier.coinReward + 'G</strong></div>' +
        '<div class="tier-prob-stats">' +
          '<strong>' + tier.probabilityPercent.toFixed(2) + '% <small>(' + tier.probabilityFraction + ')</small></strong>' +
          '<span>실제 ' + actualPct + '% (' + count + '회)</span>' +
        '</div>';
      els.tierProbList.appendChild(row);
    });
  }

  function renderMatrix() {
    els.matrixGrid.innerHTML = '';

    // Corner header
    const corner = document.createElement('div');
    corner.className = 'matrix-head';
    corner.textContent = '태\\달';
    els.matrixGrid.appendChild(corner);

    for (let col = 1; col <= 6; col++) {
      const h = document.createElement('div');
      h.className = 'matrix-head';
      h.textContent = col;
      els.matrixGrid.appendChild(h);
    }

    for (let r = 1; r <= 6; r++) {
      const rowHead = document.createElement('div');
      rowHead.className = 'matrix-head';
      rowHead.textContent = r;
      els.matrixGrid.appendChild(rowHead);

      for (let c = 1; c <= 6; c++) {
        const key = r + '-' + c;
        const tier = Logic.classifyRoll(r, c);
        const hits = state.matrixCounts[key] || 0;

        const cell = document.createElement('div');
        cell.className = 'matrix-cell ' + tier.id + (lastHitCell === key ? ' last-hit' : '');
        cell.title = '태양 ' + r + ' + 달 ' + c + ' = 합 ' + (r + c) + ' (' + tier.label + ', ' + hits + '회)';
        cell.innerHTML =
          '<span class="m-tier">' + tier.id + '</span>' +
          '<span class="m-count">' + hits + '</span>';
        els.matrixGrid.appendChild(cell);
      }
    }
  }

  function renderSumChart() {
    els.sumChart.innerHTML = '';
    let maxCount = 1;
    for (let s = 2; s <= 12; s++) {
      if ((state.sumCounts[s] || 0) > maxCount) {
        maxCount = state.sumCounts[s];
      }
    }

    for (let s = 2; s <= 12; s++) {
      const count = state.sumCounts[s] || 0;
      const pct = Math.round((count / maxCount) * 100);

      const col = document.createElement('div');
      col.className = 'sum-col' + (s === 7 ? ' lucky-7' : (s === 2 || s === 12 ? ' extreme' : ''));
      col.innerHTML =
        '<span class="sum-val">' + count + '</span>' +
        '<div class="sum-bar-track"><div class="sum-bar" style="height: ' + (count === 0 ? 4 : Math.max(8, pct)) + '%"></div></div>' +
        '<span class="sum-label">' + s + '</span>';
      els.sumChart.appendChild(col);
    }
  }

  function renderDex() {
    const ownedRelicsCount = Logic.ITEMS.filter(function (it) {
      return (state.inventory[it.id] || 0) > 0;
    }).length;
    const totalRelics = Logic.ITEMS.length;

    const allPairs = Logic.getAllUnorderedPairs();
    const unlockedPairsCount = allPairs.filter(function (p) {
      return (state.unlockedPairs[p.key] || 0) > 0;
    }).length;

    els.dexProgressPill.textContent = ownedRelicsCount + '/' + totalRelics;
    els.relicDexCount.textContent = ownedRelicsCount + ' / ' + totalRelics;
    els.relicDexBar.style.width = ((ownedRelicsCount / totalRelics) * 100) + '%';

    els.pairDexCount.textContent = unlockedPairsCount + ' / ' + allPairs.length;
    els.pairDexBar.style.width = ((unlockedPairsCount / allPairs.length) * 100) + '%';

    els.relicGrid.innerHTML = '';
    Logic.ITEMS.filter(function (item) {
      return activeTierFilter === 'ALL' || item.tier === activeTierFilter;
    }).forEach(function (item) {
      const count = state.inventory[item.id] || 0;
      const unlocked = count > 0;
      const card = document.createElement('div');
      card.className = 'relic-card ' + (unlocked ? 'unlocked' : 'locked');
      card.title = unlocked ? item.desc : '아직 획득하지 못한 유물입니다.';
      card.innerHTML =
        (unlocked ? '<span class="r-count">×' + count + '</span>' : '') +
        '<span class="tier-tag ' + item.tier + '">' + item.tier + '</span>' +
        '<span class="r-icon">' + (unlocked ? item.icon : '❓') + '</span>' +
        '<span class="r-name">' + (unlocked ? item.name : '미발견 유물') + '</span>';
      els.relicGrid.appendChild(card);
    });

    els.pairGrid.innerHTML = '';
    allPairs.forEach(function (pair) {
      const count = state.unlockedPairs[pair.key] || 0;
      const chip = document.createElement('div');
      chip.className = 'pair-chip ' + (count > 0 ? 'unlocked' : 'locked');
      chip.title = pair.d1 + ' & ' + pair.d2 + ' (' + pair.tier.label + ') · ' + count + '회';
      chip.textContent = pair.d1 + '-' + pair.d2;
      els.pairGrid.appendChild(chip);
    });
  }

  function renderHistory() {
    els.historyCountLabel.textContent = state.history.length + '건';
    if (state.history.length === 0) {
      els.historyList.innerHTML = '<div class="empty-history">아직 굴린 기록이 없습니다.</div>';
      return;
    }

    els.historyList.innerHTML = '';
    state.history.forEach(function (entry) {
      const row = document.createElement('div');
      row.className = 'history-item';
      const totalGain = entry.coinReward + entry.bonusCoins;
      row.innerHTML =
        '<span class="h-num">#' + entry.rollNumber + '</span>' +
        '<span class="h-dice">' + entry.d1 + ' + ' + entry.d2 + '</span>' +
        '<div class="h-item">' +
          '<span class="tier-tag ' + entry.tierId + '">' + entry.tierId + '</span>' +
          '<span>' + entry.itemIcon + '</span>' +
          '<span class="h-item-name">' + entry.itemName + '</span>' +
        '</div>' +
        '<span class="h-gain">+' + totalGain + 'G</span>';
      els.historyList.appendChild(row);
    });
  }

  function renderAll() {
    renderHud();
    renderTierProbTable();
    renderMatrix();
    renderSumChart();
    renderDex();
    renderHistory();
  }

  function pickHighlightEntry(results) {
    let best = results[results.length - 1];
    results.forEach(function (entry) {
      if (Logic.TIERS[entry.tierId].order >= Logic.TIERS[best.tierId].order) {
        best = entry;
      }
    });
    return best;
  }

  function handleRoll(count) {
    if (isRolling) return;
    const cost = Logic.ROLL_COSTS[count];
    if (state.coins < cost) {
      renderHud();
      return;
    }

    ensureAudioContext();
    const batch = Logic.executeRollBatch(state, count);
    if (!batch.ok) return;

    isRolling = true;
    const fast = count > 1;
    const highlight = pickHighlightEntry(batch.results);

    renderHud();
    playDiceClack(fast);
    spinCubeTo(1, els.die1, highlight.d1, fast);
    spinCubeTo(2, els.die2, highlight.d2, fast);

    const waitMs = fast ? 520 : 1080;
    window.setTimeout(function () {
      isRolling = false;
      lastHitCell = highlight.d1 + '-' + highlight.d2;

      renderDiceMeta(highlight.d1, highlight.d2, highlight.tierId);
      renderMainResult(highlight);
      renderBatchTray(batch);
      playTierFanfare(highlight.tierId);

      saveState();
      renderAll();
    }, waitMs);
  }

  function bindEvents() {
    els.btnRoll1.addEventListener('click', function () { handleRoll(1); });
    els.btnRoll5.addEventListener('click', function () { handleRoll(5); });
    els.btnRoll10.addEventListener('click', function () { handleRoll(10); });

    els.btnGrant.addEventListener('click', function () {
      state.coins += Logic.EMERGENCY_GRANT;
      playTone(659.25, 0.12, 'sine', 0.07, 0);
      playTone(880, 0.16, 'sine', 0.07, 0.08);
      saveState();
      renderHud();
    });

    els.btnPityToggle.addEventListener('click', function () {
      state.pityEnabled = !state.pityEnabled;
      saveState();
      renderHud();
    });

    els.btnSoundToggle.addEventListener('click', function () {
      state.soundEnabled = !state.soundEnabled;
      if (state.soundEnabled) {
        playTone(523.25, 0.1, 'sine', 0.06, 0);
      }
      saveState();
      renderHud();
    });

    els.btnReset.addEventListener('click', function () {
      if (isRolling) return;
      if (!els.btnReset.dataset.confirming) {
        els.btnReset.dataset.confirming = '1';
        els.btnReset.textContent = '⚠️ 한번 더 클릭';
        resetConfirmTimer = window.setTimeout(function () {
          delete els.btnReset.dataset.confirming;
          els.btnReset.textContent = '↺ 초기화';
        }, 3000);
        return;
      }

      window.clearTimeout(resetConfirmTimer);
      delete els.btnReset.dataset.confirming;
      els.btnReset.textContent = '↺ 초기화';

      state = Logic.createInitialState();
      lastHitCell = null;
      els.batchTray.classList.add('hidden');
      els.resultCard.className = 'result-card empty';
      els.resultCard.innerHTML = '<div class="result-empty-msg">주사위를 굴려 운명의 유물을 뽑아보세요!</div>';
      els.arena.classList.remove('flash-UR', 'flash-SSR', 'flash-SR');
      renderDiceMeta(1, 1, 'N');
      spinCubeTo(1, els.die1, 1, true);
      spinCubeTo(2, els.die2, 1, true);
      saveState();
      renderAll();
    });

    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab-btn').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.tab-panel').forEach(function (p) {
          p.classList.remove('active');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById(targetId).classList.add('active');
      });
    });

    els.dexFilters.addEventListener('click', function (e) {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      activeTierFilter = btn.getAttribute('data-tier');
      els.dexFilters.querySelectorAll('.filter-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderDex();
    });
  }

  function init() {
    buildDiceFaces();
    bindEvents();
    renderDiceMeta(1, 1, 'N');
    renderAll();
  }

  init();
})();
