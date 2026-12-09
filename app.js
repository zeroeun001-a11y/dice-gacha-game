(function () {
  'use strict';

  const Game = window.SimpleDiceGame;
  const STORAGE_KEY = 'simple_dice_kids_v1';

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
    totalRolls: document.getElementById('total-rolls'),
    btnSound: document.getElementById('btn-sound'),
    btnReset: document.getElementById('btn-reset'),
    die1: document.getElementById('die-1'),
    die2: document.getElementById('die-2'),
    die1Val: document.getElementById('die-1-val'),
    die2Val: document.getElementById('die-2-val'),
    eqD1: document.getElementById('eq-d1'),
    eqD2: document.getElementById('eq-d2'),
    eqSum: document.getElementById('eq-sum'),
    funMessage: document.getElementById('fun-message'),
    stickerGift: document.getElementById('sticker-gift'),
    giftIcon: document.getElementById('gift-icon'),
    giftTitle: document.getElementById('gift-title'),
    giftSub: document.getElementById('gift-sub'),
    btnRoll: document.getElementById('btn-roll'),
    stickerCount: document.getElementById('sticker-count'),
    stickerGrid: document.getElementById('sticker-grid'),
    historyList: document.getElementById('history-list')
  };

  let state = loadState();
  let isRolling = false;
  let resetTimer = null;
  let audioCtx = null;
  const angles = { 1: { x: 0, y: 0 }, 2: { x: 0, y: 0 } };

  function loadState() {
    const base = Game.createInitialState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        totalRolls: typeof parsed.totalRolls === 'number' ? parsed.totalRolls : 0,
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
        sumCounts: Object.assign({}, base.sumCounts, parsed.sumCounts || {}),
        stickers: parsed.stickers || {},
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    } catch (e) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function playTone(freq, duration, delaySec) {
    if (!state.soundEnabled) return;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    const now = audioCtx.currentTime + (delaySec || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function buildDiceFaces() {
    [els.die1, els.die2].forEach(function (cubeEl) {
      cubeEl.querySelectorAll('.face').forEach(function (faceEl) {
        const pips = Number(faceEl.getAttribute('data-pips'));
        faceEl.innerHTML = '';
        PIP_LAYOUTS[pips].forEach(function (pos) {
          const dot = document.createElement('span');
          dot.className = 'pip pip-pos-' + pos;
          faceEl.appendChild(dot);
        });
      });
    });
  }

  function spinCube(idx, cubeEl, val) {
    const target = FACE_ANGLES[val];
    const cur = angles[idx];
    const dx = (((target.x - cur.x) % 360) + 360) % 360;
    const dy = (((target.y - cur.y) % 360) + 360) % 360;
    cur.x += 720 + dx;
    cur.y += 720 + dy;
    cubeEl.style.transform = 'rotateX(' + cur.x + 'deg) rotateY(' + cur.y + 'deg)';
  }

  function renderTop() {
    els.totalRolls.textContent = state.totalRolls;
    els.btnSound.classList.toggle('active', state.soundEnabled);
    els.btnSound.textContent = state.soundEnabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
    els.btnRoll.disabled = isRolling;
  }

  function renderStickers() {
    const owned = Game.STICKERS.filter(function (s) {
      return (state.stickers[s.id] || 0) > 0;
    }).length;
    els.stickerCount.textContent = owned;

    els.stickerGrid.innerHTML = '';
    Game.STICKERS.forEach(function (s) {
      const count = state.stickers[s.id] || 0;
      const cell = document.createElement('div');
      cell.className = 'sticker-cell ' + (count > 0 ? 'owned' : 'locked');
      cell.innerHTML =
        (count > 0 ? '<span class="s-count">' + count + '개</span>' : '') +
        '<span class="s-icon">' + (count > 0 ? s.icon : '❓') + '</span>' +
        '<span class="s-name">' + (count > 0 ? s.name : '아직 없어요') + '</span>';
      els.stickerGrid.appendChild(cell);
    });
  }

  function renderHistory() {
    if (state.history.length === 0) {
      els.historyList.innerHTML = '<div class="empty-msg">아직 주사위를 굴리지 않았어요!</div>';
      return;
    }
    els.historyList.innerHTML = '';
    state.history.forEach(function (item) {
      const row = document.createElement('div');
      row.className = 'history-row';
      row.innerHTML =
        '<div class="h-left">' +
          '<span class="h-num">' + item.rollNumber + '번째</span>' +
          '<span class="h-eq">' + item.d1 + ' + ' + item.d2 + ' = ' + item.sum + '</span>' +
        '</div>' +
        '<span class="h-sticker" title="' + item.stickerName + '">' + item.stickerIcon + '</span>';
      els.historyList.appendChild(row);
    });
  }

  function renderAll() {
    renderTop();
    renderStickers();
    renderHistory();
  }

  function handleRoll() {
    if (isRolling) return;
    isRolling = true;
    renderTop();

    const result = Game.performRoll(state);
    [0, 0.14, 0.28, 0.42].forEach(function (d, i) {
      playTone(260 + i * 35, 0.06, d);
    });

    spinCube(1, els.die1, result.d1);
    spinCube(2, els.die2, result.d2);

    window.setTimeout(function () {
      isRolling = false;
      els.die1Val.textContent = result.d1;
      els.die2Val.textContent = result.d2;
      els.eqD1.textContent = result.d1;
      els.eqD2.textContent = result.d2;
      els.eqSum.textContent = result.sum;
      els.funMessage.textContent = result.message;

      els.stickerGift.classList.remove('hidden');
      els.giftIcon.textContent = result.stickerIcon;
      els.giftTitle.textContent = result.stickerName + ' 스티커를 받았어요!';
      els.giftSub.textContent = result.isNewSticker ? '🎉 처음 얻은 새 스티커예요!' : '스티커판에 하나 더 모았어요!';

      if (result.isDouble) {
        playTone(523.25, 0.18, 0);
        playTone(659.25, 0.18, 0.1);
        playTone(783.99, 0.25, 0.2);
      } else {
        playTone(440, 0.15, 0);
        playTone(587.33, 0.2, 0.09);
      }

      saveState();
      renderAll();
    }, 980);
  }

  function bindEvents() {
    els.btnRoll.addEventListener('click', handleRoll);

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && document.activeElement.tagName !== 'BUTTON') {
        e.preventDefault();
        handleRoll();
      }
    });

    els.btnSound.addEventListener('click', function () {
      state.soundEnabled = !state.soundEnabled;
      if (state.soundEnabled) playTone(523.25, 0.12, 0);
      saveState();
      renderTop();
    });

    els.btnReset.addEventListener('click', function () {
      if (isRolling) return;
      if (!els.btnReset.dataset.confirm) {
        els.btnReset.dataset.confirm = '1';
        els.btnReset.textContent = '정말 지울까요?';
        resetTimer = window.setTimeout(function () {
          delete els.btnReset.dataset.confirm;
          els.btnReset.textContent = '↺ 처음부터';
        }, 3000);
        return;
      }
      window.clearTimeout(resetTimer);
      delete els.btnReset.dataset.confirm;
      els.btnReset.textContent = '↺ 처음부터';

      state = Game.createInitialState();
      els.die1Val.textContent = '1';
      els.die2Val.textContent = '1';
      els.eqD1.textContent = '1';
      els.eqD2.textContent = '1';
      els.eqSum.textContent = '2';
      els.funMessage.textContent = '아래 버튼을 눌러 주사위를 굴려보세요! (스페이스바도 돼요!)';
      els.stickerGift.classList.add('hidden');
      spinCube(1, els.die1, 1);
      spinCube(2, els.die2, 1);
      saveState();
      renderAll();
    });

    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab-btn').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.tab-panel').forEach(function (p) {
          p.classList.remove('active');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById(target).classList.add('active');
      });
    });
  }

  buildDiceFaces();
  bindEvents();
  renderAll();
})();
