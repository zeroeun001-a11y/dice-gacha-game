(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SimpleDiceGame = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STICKERS = [
    { id: 'dog', icon: '🐶', name: '강아지' },
    { id: 'cat', icon: '🐱', name: '고양이' },
    { id: 'rabbit', icon: '🐰', name: '토끼' },
    { id: 'bear', icon: '🐻', name: '곰돌이' },
    { id: 'chick', icon: '🐥', name: '병아리' },
    { id: 'panda', icon: '🐼', name: '판다' },
    { id: 'frog', icon: '🐸', name: '개구리' },
    { id: 'whale', icon: '🐳', name: '고래' },
    { id: 'strawberry', icon: '🍓', name: '딸기' },
    { id: 'apple', icon: '🍎', name: '사과' },
    { id: 'cake', icon: '🍰', name: '케이크' },
    { id: 'icecream', icon: '🍦', name: '아이스크림' },
    { id: 'sun', icon: '☀️', name: '해님' },
    { id: 'rainbow', icon: '🌈', name: '무지개' },
    { id: 'star', icon: '⭐', name: '별님' },
    { id: 'clover', icon: '🍀', name: '네잎클로버' },
    { id: 'rocket', icon: '🚀', name: '로켓' },
    { id: 'crown', icon: '👑', name: '왕관' }
  ];

  function rollDie(rng) {
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    return Math.min(6, Math.floor(randomFn() * 6) + 1);
  }

  function getFunMessage(d1, d2) {
    const sum = d1 + d2;
    if (d1 === d2) {
      return '✨ 우와! ' + d1 + '과 ' + d2 + ', 똑같은 숫자 짝꿍이에요!';
    }
    if (sum === 12) {
      return '🎉 6 + 6 = 12! 가장 큰 숫자가 나왔어요!';
    }
    if (sum === 7) {
      return '🍀 합쳐서 7! 행운의 숫자예요!';
    }
    if (sum === 2) {
      return '🐣 1 + 1 = 2! 가장 작은 숫자가 나왔어요!';
    }
    return '🎲 ' + d1 + ' 더하기 ' + d2 + '은(는) ' + sum + '이에요!';
  }

  function createInitialState() {
    const sumCounts = {};
    for (let s = 2; s <= 12; s++) {
      sumCounts[s] = 0;
    }

    return {
      totalRolls: 0,
      soundEnabled: true,
      sumCounts: sumCounts,
      stickers: {},
      history: []
    };
  }

  function performRoll(state, rng) {
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    const d1 = rollDie(randomFn);
    const d2 = rollDie(randomFn);
    const sum = d1 + d2;
    const isDouble = d1 === d2;
    const sticker = STICKERS[Math.floor(randomFn() * STICKERS.length)];

    state.totalRolls += 1;
    state.sumCounts[sum] = (state.sumCounts[sum] || 0) + 1;

    const isNewSticker = !state.stickers[sticker.id];
    state.stickers[sticker.id] = (state.stickers[sticker.id] || 0) + 1;

    const entry = {
      rollNumber: state.totalRolls,
      d1: d1,
      d2: d2,
      sum: sum,
      isDouble: isDouble,
      message: getFunMessage(d1, d2),
      stickerId: sticker.id,
      stickerIcon: sticker.icon,
      stickerName: sticker.name,
      isNewSticker: isNewSticker
    };

    state.history.unshift(entry);
    if (state.history.length > 30) {
      state.history = state.history.slice(0, 30);
    }

    return entry;
  }

  return {
    STICKERS: STICKERS,
    rollDie: rollDie,
    getFunMessage: getFunMessage,
    createInitialState: createInitialState,
    performRoll: performRoll
  };
}));
