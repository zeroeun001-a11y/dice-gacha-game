(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DiceGachaLogic = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TIERS = {
    UR: {
      id: 'UR',
      name: '신화',
      label: 'UR · 신화',
      color: '#ff4d8d',
      glow: 'rgba(255, 77, 141, 0.55)',
      probabilityFraction: '2/36',
      probabilityPercent: (2 / 36) * 100,
      coinReward: 600,
      scoreReward: 1000,
      ruleText: '극단 더블 (1+1 또는 6+6)',
      order: 5
    },
    SSR: {
      id: 'SSR',
      name: '전설',
      label: 'SSR · 전설',
      color: '#ffb703',
      glow: 'rgba(255, 183, 3, 0.5)',
      probabilityFraction: '4/36',
      probabilityPercent: (4 / 36) * 100,
      coinReward: 220,
      scoreReward: 350,
      ruleText: '일반 더블 (2+2, 3+3, 4+4, 5+5)',
      order: 4
    },
    SR: {
      id: 'SR',
      name: '영웅',
      label: 'SR · 영웅',
      color: '#a855f7',
      glow: 'rgba(168, 85, 247, 0.45)',
      probabilityFraction: '6/36',
      probabilityPercent: (6 / 36) * 100,
      coinReward: 110,
      scoreReward: 150,
      ruleText: '럭키 세븐 (주사위 합 7)',
      order: 3
    },
    R: {
      id: 'R',
      name: '희귀',
      label: 'R · 희귀',
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.4)',
      probabilityFraction: '8/36',
      probabilityPercent: (8 / 36) * 100,
      coinReward: 50,
      scoreReward: 60,
      ruleText: '엣지 넘버 (합 3, 4, 10, 11 비더블)',
      order: 2
    },
    N: {
      id: 'N',
      name: '일반',
      label: 'N · 일반',
      color: '#94a3b8',
      glow: 'rgba(148, 163, 184, 0.25)',
      probabilityFraction: '16/36',
      probabilityPercent: (16 / 36) * 100,
      coinReward: 10,
      scoreReward: 20,
      ruleText: '일상 조합 (합 5, 6, 8, 9 비더블)',
      order: 1
    }
  };

  const TIER_ORDER = ['UR', 'SSR', 'SR', 'R', 'N'];

  const ITEMS = [
    // UR (4)
    { id: 'ur_crown', tier: 'UR', name: '천공의 쌍둥이 왕관', icon: '👑', desc: '두 별의 축복이 깃든 절대자의 왕관' },
    { id: 'ur_nebula', tier: 'UR', name: '성운의 심장 오브', icon: '🌌', desc: '무한한 은하의 확률을 품은 보주' },
    { id: 'ur_phoenix', tier: 'UR', name: '불사조의 황금 깃털', icon: '🔥', desc: '꺼지지 않는 영원의 불꽃이 깃든 깃털' },
    { id: 'ur_chronos', tier: 'UR', name: '시공의 회중시계', icon: '⏳', desc: '운명의 바늘을 되돌리는 신화적 유물' },

    // SSR (5)
    { id: 'ssr_dragon', tier: 'SSR', name: '청룡의 비늘 부적', icon: '🐉', desc: '거센 파도를 다스리는 고대 용의 증표' },
    { id: 'ssr_trident', tier: 'SSR', name: '심해의 삼지창', icon: '🔱', desc: '바다의 제왕이 휘두르던 전설의 무기' },
    { id: 'ssr_prism', tier: 'SSR', name: '프리즘 크리스탈', icon: '💎', desc: '일곱 빛깔 행운을 굴절시키는 보석' },
    { id: 'ssr_moon', tier: 'SSR', name: '월식의 은빛 나침반', icon: '🌙', desc: '가장 어두운 밤에도 보물을 가리키는 지침' },
    { id: 'ssr_sword', tier: 'SSR', name: '별빛 성검', icon: '⚔️', desc: '운명의 주사위가 선택한 용사의 검' },

    // SR (6)
    { id: 'sr_clover', tier: 'SR', name: '무지개 네잎클로버', icon: '🍀', desc: '합 7의 기운이 응축된 행운의 잎' },
    { id: 'sr_lantern', tier: 'SR', name: '마법사의 부유 등불', icon: '🏮', desc: '허공에 떠서 길을 비추는 신비한 등' },
    { id: 'sr_potion', tier: 'SR', name: '행운의 엘릭서', icon: '🧪', desc: '한 방울만으로도 미소가 번지는 비약' },
    { id: 'sr_owl', tier: 'SR', name: '지혜의 수정 부엉이', icon: '🦉', desc: '확률의 이치를 꿰뚫어 보는 수호령' },
    { id: 'sr_harp', tier: 'SR', name: '음유시인의 하프', icon: '🎵', desc: '주사위 소리와 어우러지는 황금 선율' },
    { id: 'sr_key', tier: 'SR', name: '비밀 금고의 열쇠', icon: '🗝️', desc: '잠든 보물 상자를 여는 마스터 키' },

    // R (7)
    { id: 'r_gem', tier: 'R', name: '루비 원석', icon: '♦️', desc: '붉게 빛나는 정열의 보석 원석' },
    { id: 'r_shield', tier: 'R', name: '수호 기사의 방패', icon: '🛡️', desc: '단단한 신념이 새겨진 은빛 방패' },
    { id: 'r_scroll', tier: 'R', name: '고대 마법 두루마리', icon: '📜', desc: '확률 주문이 적힌 양피지 문서' },
    { id: 'r_ring', tier: 'R', name: '행성 각인 반지', icon: '💍', desc: '작은 별자리가 새겨진 수공예 반지' },
    { id: 'r_feather', tier: 'R', name: '그리핀의 깃털', icon: '🪶', desc: '바람을 가르는 가벼운 전설 짐승의 깃' },
    { id: 'r_hourglass', tier: 'R', name: '사막의 모래시계', icon: '⌛', desc: '황금빛 모래가 흐르는 정교한 시계' },
    { id: 'r_dice', tier: 'R', name: '상아 세공 주사위', icon: '🎲', desc: '장인이 깎아 만든 클래식 주사위' },

    // N (8)
    { id: 'n_coin', tier: 'N', name: '낡은 구리 동전', icon: '🪙', desc: '오랜 여정의 흔적이 남은 동전' },
    { id: 'n_bread', tier: 'N', name: '모험가의 갓 구운 빵', icon: '🥖', desc: '든든하게 배를 채워주는 따뜻한 빵' },
    { id: 'n_leaf', tier: 'N', name: '푸른 숲의 나뭇잎', icon: '🍃', desc: '아침 이슬을 머금은 싱그러운 잎사귀' },
    { id: 'n_stone', tier: 'N', name: '반짝이는 강돌', icon: '🪨', desc: '강물에 깎여 매끈해진 조약돌' },
    { id: 'n_candle', tier: 'N', name: '따뜻한 밀랍 초', icon: '🕯️', desc: '은은한 향기가 나는 작은 양초' },
    { id: 'n_shell', tier: 'N', name: '바다의 소라 껍데기', icon: '🐚', desc: '귀를 대면 파도 소리가 들리는 껍데기' },
    { id: 'n_acorn', tier: 'N', name: '황금 도토리', icon: '🌰', desc: '다람쥐가 아끼던 통통한 도토리' },
    { id: 'n_clover', tier: 'N', name: '평범한 세잎클로버', icon: '☘️', desc: '작지만 소소한 행복을 주는 클로버' }
  ];

  const ROLL_COSTS = {
    1: 100,
    5: 450,
    10: 900
  };

  const PITY_THRESHOLD = 10;
  const NEW_ITEM_BONUS = 150;
  const NEW_PAIR_BONUS = 100;
  const STARTING_COINS = 1000;
  const EMERGENCY_GRANT = 500;

  function validateDieValue(value) {
    if (!Number.isInteger(value) || value < 1 || value > 6) {
      throw new Error('Die value must be an integer between 1 and 6, got: ' + value);
    }
  }

  function classifyRoll(d1, d2) {
    validateDieValue(d1);
    validateDieValue(d2);

    const sum = d1 + d2;
    const isDouble = d1 === d2;

    if (isDouble && (d1 === 1 || d1 === 6)) {
      return TIERS.UR;
    }
    if (isDouble) {
      return TIERS.SSR;
    }
    if (sum === 7) {
      return TIERS.SR;
    }
    if (sum === 3 || sum === 4 || sum === 10 || sum === 11) {
      return TIERS.R;
    }
    return TIERS.N;
  }

  function getPairKey(d1, d2) {
    validateDieValue(d1);
    validateDieValue(d2);
    return d1 <= d2 ? d1 + '-' + d2 : d2 + '-' + d1;
  }

  function getAllUnorderedPairs() {
    const pairs = [];
    for (let a = 1; a <= 6; a++) {
      for (let b = a; b <= 6; b++) {
        pairs.push({
          key: a + '-' + b,
          d1: a,
          d2: b,
          sum: a + b,
          isDouble: a === b,
          tier: classifyRoll(a, b)
        });
      }
    }
    return pairs;
  }

  function getItemsByTier(tierId) {
    return ITEMS.filter(function (item) {
      return item.tier === tierId;
    });
  }

  function pickRandomItem(tierId, rng) {
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    const pool = getItemsByTier(tierId);
    if (pool.length === 0) {
      throw new Error('No items found for tier: ' + tierId);
    }
    const index = Math.floor(randomFn() * pool.length);
    return pool[Math.min(index, pool.length - 1)];
  }

  function rollSingleDie(rng) {
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    return Math.min(6, Math.floor(randomFn() * 6) + 1);
  }

  function rollTwoDice(options) {
    const opts = options || {};
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    const forceDoublePity = Boolean(opts.forceDoublePity);

    let d1;
    let d2;
    if (forceDoublePity) {
      // 천장 발동 시 6가지 더블 (1+1 ~ 6+6) 중 동일 확률로 선택 -> SSR(4/6) 또는 UR(2/6)
      d1 = rollSingleDie(rng);
      d2 = d1;
    } else {
      d1 = rollSingleDie(rng);
      d2 = rollSingleDie(rng);
    }

    const tier = classifyRoll(d1, d2);
    const item = pickRandomItem(tier.id, rng);

    return {
      d1: d1,
      d2: d2,
      sum: d1 + d2,
      isDouble: d1 === d2,
      pairKey: getPairKey(d1, d2),
      tier: tier,
      item: item,
      wasPity: forceDoublePity
    };
  }

  function createInitialState() {
    const matrix = {};
    for (let r = 1; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        matrix[r + '-' + c] = 0;
      }
    }

    const sumCounts = {};
    for (let s = 2; s <= 12; s++) {
      sumCounts[s] = 0;
    }

    return {
      coins: STARTING_COINS,
      score: 0,
      totalRolls: 0,
      pityEnabled: true,
      pityCounter: 0,
      soundEnabled: true,
      tierCounts: { UR: 0, SSR: 0, SR: 0, R: 0, N: 0 },
      sumCounts: sumCounts,
      matrixCounts: matrix,
      inventory: {},
      unlockedPairs: {},
      history: []
    };
  }

  function executeRollBatch(state, count, rng) {
    if (!ROLL_COSTS[count]) {
      throw new Error('Unsupported roll count: ' + count);
    }
    const cost = ROLL_COSTS[count];
    if (state.coins < cost) {
      return { ok: false, reason: 'INSUFFICIENT_COINS', cost: cost };
    }

    state.coins -= cost;
    const results = [];
    let totalCoinReward = 0;
    let totalBonusCoins = 0;
    let totalScoreReward = 0;

    for (let i = 0; i < count; i++) {
      const triggerPity = state.pityEnabled && state.pityCounter >= (PITY_THRESHOLD - 1);
      const roll = rollTwoDice({ rng: rng, forceDoublePity: triggerPity });

      state.totalRolls += 1;
      state.tierCounts[roll.tier.id] += 1;
      state.sumCounts[roll.sum] += 1;
      state.matrixCounts[roll.d1 + '-' + roll.d2] += 1;

      if (roll.tier.id === 'UR' || roll.tier.id === 'SSR') {
        state.pityCounter = 0;
      } else {
        state.pityCounter += 1;
      }

      const isNewItem = !state.inventory[roll.item.id];
      state.inventory[roll.item.id] = (state.inventory[roll.item.id] || 0) + 1;

      const isNewPair = !state.unlockedPairs[roll.pairKey];
      state.unlockedPairs[roll.pairKey] = (state.unlockedPairs[roll.pairKey] || 0) + 1;

      const bonusCoins = (isNewItem ? NEW_ITEM_BONUS : 0) + (isNewPair ? NEW_PAIR_BONUS : 0);
      const coinGain = roll.tier.coinReward + bonusCoins;

      state.coins += coinGain;
      state.score += roll.tier.scoreReward;

      totalCoinReward += roll.tier.coinReward;
      totalBonusCoins += bonusCoins;
      totalScoreReward += roll.tier.scoreReward;

      const entry = {
        rollNumber: state.totalRolls,
        d1: roll.d1,
        d2: roll.d2,
        sum: roll.sum,
        isDouble: roll.isDouble,
        pairKey: roll.pairKey,
        tierId: roll.tier.id,
        itemId: roll.item.id,
        itemName: roll.item.name,
        itemIcon: roll.item.icon,
        coinReward: roll.tier.coinReward,
        bonusCoins: bonusCoins,
        isNewItem: isNewItem,
        isNewPair: isNewPair,
        wasPity: roll.wasPity
      };

      results.push(entry);
      state.history.unshift(entry);
    }

    if (state.history.length > 60) {
      state.history = state.history.slice(0, 60);
    }

    return {
      ok: true,
      cost: cost,
      results: results,
      totalCoinReward: totalCoinReward,
      totalBonusCoins: totalBonusCoins,
      totalScoreReward: totalScoreReward
    };
  }

  return {
    TIERS: TIERS,
    TIER_ORDER: TIER_ORDER,
    ITEMS: ITEMS,
    ROLL_COSTS: ROLL_COSTS,
    PITY_THRESHOLD: PITY_THRESHOLD,
    NEW_ITEM_BONUS: NEW_ITEM_BONUS,
    NEW_PAIR_BONUS: NEW_PAIR_BONUS,
    STARTING_COINS: STARTING_COINS,
    EMERGENCY_GRANT: EMERGENCY_GRANT,
    classifyRoll: classifyRoll,
    getPairKey: getPairKey,
    getAllUnorderedPairs: getAllUnorderedPairs,
    getItemsByTier: getItemsByTier,
    pickRandomItem: pickRandomItem,
    rollTwoDice: rollTwoDice,
    createInitialState: createInitialState,
    executeRollBatch: executeRollBatch
  };
}));
