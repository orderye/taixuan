/**
 * 太玄经卜卦与象数核心引擎
 * 基于扬雄《太玄经》、司马光《集注太玄经》及黄宗羲《易学象数论·太玄蓍法》
 */

export const SHOU_NAMES = [
  '中','周','礥','闲','少','戾','上','干','狩',
  '羡','差','童','增','锐','达','交','耎','徯',
  '从','进','释','格','夷','乐','争','务','事',
  '更','断','毅','装','众','密','亲','敛','强',
  '睟','盛','居','法','应','迎','遇','灶','大',
  '廓','文','礼','逃','唐','常','度','永','昆',
  '减','唫','守','翕','聚','积','饰','疑','视',
  '沈','内','去','晦','瞢','穷','割','止','坚',
  '成','致','失','剧','驯','将','难','勤','养',
];

export const ZAN_POSITIONS = [
  { index: 1, name: '初一', category: '思', level: '下', subName: '思内' },
  { index: 2, name: '次二', category: '思', level: '中', subName: '思中' },
  { index: 3, name: '次三', category: '思', level: '上', subName: '思外' },
  { index: 4, name: '次四', category: '福', level: '下', subName: '福小' },
  { index: 5, name: '次五', category: '福', level: '中', subName: '福中' },
  { index: 6, name: '次六', category: '福', level: '上', subName: '福大' },
  { index: 7, name: '次七', category: '祸', level: '下', subName: '祸生' },
  { index: 8, name: '次八', category: '祸', level: '中', subName: '祸中' },
  { index: 9, name: '上九', category: '祸', level: '上', subName: '祸极' },
];

export const ZAN_WUXING = {
  1: '水', 2: '火', 3: '木', 4: '金', 5: '土',
  6: '水', 7: '火', 8: '木', 9: '金',
};

export const SAN_XUAN = ['天玄', '地玄', '人玄'];

export const JIU_TIAN = [
  '中天', '羡天', '从天', '更天', '睟天',
  '廓天', '减天', '沈天', '成天',
];

export const ROUND_ROLES = ['方', '州', '部', '家', '赞·高位', '赞·低位'];

export const VALUE_CN = ['', '一', '二', '三'];

/**
 * 方州部家（1-3）转首序（1-81）
 */
export function shouIndex(fang, zhou, bu, jia) {
  return (fang - 1) * 27 + (zhou - 1) * 9 + (bu - 1) * 3 + jia;
}

/**
 * 首序（1-81）转方州部家（1-3）
 */
export function shouPosition(index) {
  const i = index - 1;
  return {
    fang: Math.floor(i / 27) + 1,
    zhou: Math.floor((i % 27) / 9) + 1,
    bu: Math.floor((i % 9) / 3) + 1,
    jia: (i % 3) + 1,
  };
}

/**
 * 首之阴阳（奇为阳，偶为阴）
 */
export function shouYinYang(index) {
  return index % 2 === 1 ? '阳' : '阴';
}

/**
 * 获取九天归属
 */
export function getJiuTian(index) {
  return JIU_TIAN[Math.floor((index - 1) / 9)] || '中天';
}

/**
 * 获取首结构信息
 */
export function getShouInfo(index) {
  const pos = shouPosition(index);
  return {
    index,
    name: SHOU_NAMES[index - 1],
    fang: pos.fang,
    zhou: pos.zhou,
    bu: pos.bu,
    jia: pos.jia,
    xuan: SAN_XUAN[pos.fang - 1],
    jiuTian: getJiuTian(index),
    yinYang: shouYinYang(index),
    position: `${pos.fang}-${pos.zhou}-${pos.bu}-${pos.jia}`,
    digits: [pos.fang, pos.zhou, pos.bu, pos.jia],
  };
}

export function zanGlobalIndex(shouIdx, zanPos) {
  return (shouIdx - 1) * 9 + zanPos;
}

/**
 * 昼夜判定：阳首奇昼偶夜，阴首奇夜偶昼
 */
export function zanDayNight(shouIdx, zanPos) {
  const yinYang = shouYinYang(shouIdx);
  const isOdd = zanPos % 2 === 1;
  if (yinYang === '阳') return isOdd ? '昼' : '夜';
  return isOdd ? '夜' : '昼';
}

/**
 * 休咎判定：逢昼为休，逢夜为咎
 */
export function zanXiuJiu(shouIdx, zanPos) {
  return zanDayNight(shouIdx, zanPos) === '昼' ? '休' : '咎';
}

/**
 * 构建精确的太玄四画文本符号（修复原版三断误画成两段的 BUG）
 * 1 = 一画（连续）, 2 = 二画（两段）, 3 = 三画（三段）
 * 自上而下为：方、州、部、家
 */
export function buildShouSymbol(fang, zhou, bu, jia) {
  const line = (v) => {
    if (v === 1) return '━━━━━━━';
    if (v === 2) return '━━━ ━━━';
    return '━━ ━━ ━━';
  };
  return [line(fang), line(zhou), line(bu), line(jia)];
}

/**
 * 渲染高精度 SVG 太玄四画玄象图
 * digits: [fang, zhou, bu, jia]，每项为 1 / 2 / 3（0 或 null 表示尚未起出）
 */
export function renderShouSvg(digits, options = {}) {
  const { width = 96, height = 64, strokeWidth = 6, className = 'tx-symbol-svg' } = options;
  const rows = [0, 1, 2, 3];
  const yPositions = [10, 24, 38, 52];
  const padX = 4;
  const fullW = width - padX * 2;
  const gap = 8;

  const lines = rows.map((rowIdx) => {
    const val = digits[rowIdx];
    const y = yPositions[rowIdx];
    if (!val) {
      return `<line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="currentColor" stroke-width="2" stroke-dasharray="4 6" opacity="0.25" stroke-linecap="round"/>`;
    }
    if (val === 1) {
      return `<line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round"/>`;
    }
    if (val === 2) {
      const seg = (fullW - gap) / 2;
      return (
        `<line x1="${padX}" y1="${y}" x2="${padX + seg}" y2="${y}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round"/>` +
        `<line x1="${padX + seg + gap}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round"/>`
      );
    }
    const seg = (fullW - gap * 2) / 3;
    return (
      `<line x1="${padX}" y1="${y}" x2="${padX + seg}" y2="${y}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round"/>` +
      `<line x1="${padX + seg + gap}" y1="${y}" x2="${padX + seg * 2 + gap}" y2="${y}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round"/>` +
      `<line x1="${padX + seg * 2 + gap * 2}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round"/>`
    );
  }).join('');

  return `<svg class="${className}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">${lines}</svg>`;
}

/**
 * 揲蓍法 — 单次（33策，挂一余32，两揲归奇，得7/8/9映射1/2/3）
 * 返回详细分策过程以便展示仪式感
 */
export function singleYangDetail(rng) {
  const rand = rng || Math.random;
  let sticks = 33;
  sticks -= 1; // 挂一，余32

  const left1 = Math.floor(rand() * (sticks - 1)) + 1;
  const right1 = sticks - left1;
  const rem1L = left1 % 3 === 0 ? 3 : left1 % 3;
  const rem1R = right1 % 3 === 0 ? 3 : right1 % 3;
  const firstRemainder = rem1L + rem1R;
  sticks -= firstRemainder;

  const left2 = Math.floor(rand() * (sticks - 1)) + 1;
  const right2 = sticks - left2;
  const rem2L = left2 % 3 === 0 ? 3 : left2 % 3;
  const rem2R = right2 % 3 === 0 ? 3 : right2 % 3;
  const secondRemainder = rem2L + rem2R;
  sticks -= secondRemainder;

  const quotient = sticks / 3;
  let value;
  if (quotient === 7) value = 1;
  else if (quotient === 8) value = 2;
  else if (quotient === 9) value = 3;
  else value = Math.floor(rand() * 3) + 1;

  return {
    value,
    quotient,
    sticksLeft: sticks,
    steps: [
      { left: left1, right: right1, rem: firstRemainder },
      { left: left2, right: right2, rem: secondRemainder },
    ],
  };
}

export function singleYang(rng) {
  return singleYangDetail(rng).value;
}

/**
 * 硬币法 — 单次（三枚铜钱）
 */
export function singleCoinToss(rng) {
  const rand = rng || Math.random;
  const coins = [rand() < 0.5, rand() < 0.5, rand() < 0.5];
  const yangCount = coins.filter(Boolean).length;
  let value;
  if (yangCount <= 1) value = 1;
  else if (yangCount === 2) value = 2;
  else value = 3;
  return { value, coins, yangCount };
}

/**
 * 单轮起卦统一接口（供手动逐揲或自动六揲使用）
 */
export function castSingleRound(method, roundIndex, rng) {
  const role = ROUND_ROLES[roundIndex];
  if (method === 'sticks') {
    const detail = singleYangDetail(rng);
    return {
      round: roundIndex + 1,
      role,
      label: role,
      value: detail.value,
      valueText: VALUE_CN[detail.value],
      quotient: detail.quotient,
      sticksLeft: detail.sticksLeft,
      steps: detail.steps,
      coins: null,
      coinsText: null,
    };
  }
  const toss = singleCoinToss(rng);
  return {
    round: roundIndex + 1,
    role,
    label: role,
    value: toss.value,
    valueText: VALUE_CN[toss.value],
    coins: toss.coins,
    coinsText: toss.coins.map((c) => (c ? '阳' : '阴')),
    yangCount: toss.yangCount,
  };
}

/**
 * 完整六揲（揲蓍法）
 */
export function divineBySticks(rng) {
  const rand = rng || Math.random;
  const rounds = [];
  for (let i = 0; i < 6; i++) {
    rounds.push(castSingleRound('sticks', i, rand));
  }
  return buildResultFromRounds('sticks', rounds);
}

/**
 * 完整六揲（硬币法）
 */
export function divineByCoins(rng) {
  const rand = rng || Math.random;
  const rounds = [];
  for (let i = 0; i < 6; i++) {
    rounds.push(castSingleRound('coins', i, rand));
  }
  return buildResultFromRounds('coins', rounds);
}

/**
 * 从六揲结果构建完整卦象
 */
export function buildResultFromRounds(method, rounds, date = new Date()) {
  const [r1, r2, r3, r4, r5, r6] = rounds;
  const shouIdx = shouIndex(r1.value, r2.value, r3.value, r4.value);
  const zanPos = (r5.value - 1) * 3 + r6.value;
  return buildResult(shouIdx, zanPos, { method, rounds }, date);
}

export function getBiao(zanPos) {
  if ([1, 5, 7].includes(zanPos)) return { type: '经', members: [1, 5, 7], timeHint: '旦筮用经' };
  if ([3, 4, 8].includes(zanPos)) return { type: '纬', members: [3, 4, 8], timeHint: '夕筮用纬' };
  if ([2, 6, 9].includes(zanPos)) return { type: '杂', members: [2, 6, 9], timeHint: '中筮用杂' };
  return { type: '未知', members: [], timeHint: '' };
}

/**
 * 当前时辰对应的太玄三表（旦/中/夕）
 */
export function getCurrentBiaoByHour(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 11) return { period: '旦', biao: '经', desc: '旦筮用经（初一 · 次五 · 次七）' };
  if (h >= 11 && h < 17) return { period: '中', biao: '杂', desc: '中筮用杂（次二 · 次六 · 上九）' };
  return { period: '夕', biao: '纬', desc: '夕筮用纬（次三 · 次四 · 次八）' };
}

export function getTimeFactor(date = new Date()) {
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 5) return '春';
  if (month >= 6 && month <= 8) return '夏';
  if (month >= 9 && month <= 11) return '秋';
  return '冬';
}

/**
 * 太玄首气：推算今日当令值首
 * 扬雄《太玄》以冬至起《中》首，81首配周天365.25日，每首主4.5日（729赞，二赞一日，加踦赢二赞）
 */
export function getTodayShou(date = new Date()) {
  const y = date.getFullYear();
  // 近似冬至日（12月21日）
  const thisSolstice = new Date(y, 11, 21);
  const prevSolstice = date >= thisSolstice ? thisSolstice : new Date(y - 1, 11, 21);
  const diffDays = Math.floor((new Date(y, date.getMonth(), date.getDate()) - prevSolstice) / 86400000);
  // 81首均分365.25日，每首约4.509日
  const idx = (Math.floor(diffDays / 4.509259) % 81) + 1;
  // 每日二赞（昼夜各一），计算今日所在赞位 1-9
  const dayInShou = diffDays - Math.floor((idx - 1) * 4.509259);
  const isNight = date.getHours() >= 18 || date.getHours() < 6;
  const zanPos = Math.min(9, Math.max(1, dayInShou * 2 + (isNight ? 2 : 1)));
  return {
    shouInfo: getShouInfo(idx),
    zanPos,
    zanInfo: ZAN_POSITIONS[zanPos - 1],
    daysSinceSolstice: diffDays,
  };
}

export function buildResult(shouIdx, zanPos, meta, date = new Date()) {
  const shou = getShouInfo(shouIdx);
  const zanInfo = ZAN_POSITIONS[zanPos - 1];
  const zanGlobal = zanGlobalIndex(shouIdx, zanPos);
  const dayNight = zanDayNight(shouIdx, zanPos);
  const xiuJiu = zanXiuJiu(shouIdx, zanPos);
  const wuxing = ZAN_WUXING[zanPos];
  const biao = getBiao(zanPos);
  const symbol = buildShouSymbol(shou.fang, shou.zhou, shou.bu, shou.jia);

  return {
    shou: {
      ...shou,
      symbol,
    },
    zan: {
      position: zanPos,
      name: zanInfo.name,
      subName: zanInfo.subName,
      category: zanInfo.category,
      level: zanInfo.level,
      globalIndex: zanGlobal,
      wuxing,
      dayNight,
      xiuJiu,
    },
    biao,
    fourFactors: {
      star: wuxing,
      time: getTimeFactor(date),
      number: dayNight,
      ci: zanInfo.name,
    },
    meta,
  };
}

export function judgeFortune(result) {
  const { shou, zan } = result;
  const states = [];
  for (let i = 1; i <= 9; i++) {
    states.push(zanDayNight(shou.index, i) === '昼' ? '从' : '违');
  }
  const jing = [1, 5, 7].map((i) => states[i - 1]);
  const wei = [3, 4, 8].map((i) => states[i - 1]);
  const za = [2, 6, 9].map((i) => states[i - 1]);

  const biaoType = result.biao.type;
  let activeGroup;
  if (biaoType === '经') activeGroup = jing;
  else if (biaoType === '纬') activeGroup = wei;
  else activeGroup = za;

  const [a, b, c] = activeGroup;
  const pattern =
    (a === '从' ? '一从' : '一违') +
    (b === '从' ? '二从' : '二违') +
    (c === '从' ? '三从' : '三违');

  const fortuneMap = {
    '一从二从三从': { level: '大休', desc: '三皆从，大吉之象', tag: 'tag-jade' },
    '一从二从三违': { level: '始中休终咎', desc: '先吉后凶，宜早行慎终', tag: 'tag-gold' },
    '一从二违三违': { level: '始休中终咎', desc: '初吉后凶，中末宜守', tag: 'tag-gold' },
    '一从二违三从': { level: '始休中咎终休', desc: '吉中带凶，中间宜守终得安', tag: 'tag-jade' },
    '一违二从三从': { level: '始咎中终休', desc: '先凶后吉，宜待时而动', tag: 'tag-jade' },
    '一违二从三违': { level: '始咎中休终咎', desc: '凶中藏吉，中段可进须防后变', tag: 'tag-gold' },
    '一违二违三从': { level: '始中咎终休', desc: '先难后易，守正终得安', tag: 'tag-jade' },
    '一违二违三违': { level: '大咎', desc: '三皆违，大凶之象，宜静守自省', tag: 'tag-vermilion' },
  };

  const fortune = fortuneMap[pattern] || { level: '未知', desc: '', tag: 'tag-gold' };

  return {
    pattern,
    currentZanXiuJiu: zan.xiuJiu,
    level: fortune.level,
    desc: fortune.desc,
    tag: fortune.tag,
    tableStates: { '经': jing, '纬': wei, '杂': za },
  };
}

export function seededRNG(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}
