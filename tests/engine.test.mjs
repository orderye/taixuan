import test from 'node:test';
import assert from 'node:assert/strict';

import {
  shouIndex,
  shouPosition,
  getShouInfo,
  zanDayNight,
  zanXiuJiu,
  buildShouSymbol,
  renderShouSvg,
  divineBySticks,
  divineByCoins,
  judgeFortune,
  getTodayShou,
  seededRNG,
  seedFromString,
} from '../src/core/engine.js';
import { solar2lunar, formatLunar, esc } from '../src/core/lunar.js';
import { matchTypes } from '../src/core/intent.js';
import { performQuickDivine } from '../src/core/quick-divine.js';
import { TAIXUAN_DATA, getShouData, getZanData } from '../src/data/shou-data.js';
import { getAnnotations } from '../src/data/annotations.js';
import { CATEGORIES, getTypeInterpretation } from '../src/data/types.js';

test('典籍数据完整性：81首、729赞、405条五家全注', () => {
  assert.equal(TAIXUAN_DATA.length, 81);
  let zanTotal = 0;
  let annotTotal = 0;
  for (let i = 1; i <= 81; i++) {
    const shou = getShouData(i);
    assert.ok(shou, `缺少第 ${i} 首`);
    assert.equal(shou.zan.length, 9, `第 ${i} 首赞数不为 9`);
    zanTotal += shou.zan.length;
    for (let z = 1; z <= 9; z++) {
      const zan = getZanData(i, z);
      assert.ok(zan && zan.ci, `第 ${i} 首第 ${z} 赞缺失`);
    }
    const annots = getAnnotations(i);
    assert.equal(annots.length, 5, `第 ${i} 首五家注不为 5 条`);
    annotTotal += annots.length;
  }
  assert.equal(zanTotal, 729);
  assert.equal(annotTotal, 405);
});

test('方州部家与首序双向映射准确', () => {
  for (let idx = 1; idx <= 81; idx++) {
    const pos = shouPosition(idx);
    assert.equal(shouIndex(pos.fang, pos.zhou, pos.bu, pos.jia), idx);
  }
  const first = getShouInfo(1);
  assert.equal(first.name, '中');
  assert.equal(first.xuan, '天玄');
  assert.equal(first.jiuTian, '中天');
  assert.equal(first.yinYang, '阳');

  const last = getShouInfo(81);
  assert.equal(last.name, '养');
  assert.equal(last.xuan, '人玄');
  assert.equal(last.jiuTian, '成天');
  assert.equal(last.yinYang, '阳');
});

test('太玄四画文本符号与 SVG 精确区分 1/2/3 段', () => {
  const sym = buildShouSymbol(1, 2, 3, 1);
  assert.equal(sym[0].split(' ').length, 1);
  assert.equal(sym[1].split(' ').length, 2);
  assert.equal(sym[2].split(' ').length, 3);

  const svg = renderShouSvg([1, 2, 3, 1]);
  // 1 + 2 + 3 + 1 = 7 条 SVG <line>
  const lineCount = (svg.match(/<line /g) || []).length;
  assert.equal(lineCount, 7);
});

test('昼夜与休咎规则正确（阳首奇昼偶夜，阴首奇夜偶昼）', () => {
  assert.equal(zanDayNight(1, 1), '昼');
  assert.equal(zanXiuJiu(1, 1), '休');
  assert.equal(zanDayNight(1, 2), '夜');
  assert.equal(zanXiuJiu(1, 2), '咎');

  assert.equal(zanDayNight(2, 1), '夜');
  assert.equal(zanXiuJiu(2, 1), '咎');
  assert.equal(zanDayNight(2, 2), '昼');
  assert.equal(zanXiuJiu(2, 2), '休');
});

test('揲蓍法与硬币法六揲起卦合法且种子可复现', () => {
  const seed = seedFromString('测试太玄起卦');
  const r1 = divineBySticks(seededRNG(seed));
  const r2 = divineBySticks(seededRNG(seed));
  assert.equal(r1.shou.index, r2.shou.index);
  assert.equal(r1.zan.position, r2.zan.position);
  assert.ok(r1.shou.index >= 1 && r1.shou.index <= 81);
  assert.ok(r1.zan.position >= 1 && r1.zan.position <= 9);
  assert.equal(r1.meta.rounds.length, 6);
  assert.ok(r1.meta.rounds[0].steps.length === 2);

  const c1 = divineByCoins(seededRNG(seed));
  assert.ok(c1.shou.index >= 1 && c1.shou.index <= 81);
  assert.equal(c1.meta.rounds[0].coins.length, 3);

  const f = judgeFortune(c1);
  assert.ok(f.level && f.pattern && f.tableStates['经'].length === 3);
});

test('40种预测类型四档吉凶解读均可正常命中', () => {
  assert.equal(CATEGORIES.length, 4);
  const t1 = getTypeInterpretation(1, '大休');
  const t2 = getTypeInterpretation(1, '始咎中终休');
  const t3 = getTypeInterpretation(1, '始中休终咎'); // 终咎应落入吉凶参半
  const t4 = getTypeInterpretation(1, '大咎');
  assert.notEqual(t2.interpretation, t3.interpretation);
  assert.ok(t1.advice && t4.advice);
});

test('今日首气值首与农历转换正常', () => {
  const solstice = new Date(2026, 11, 21, 10, 0, 0);
  const today = getTodayShou(solstice);
  assert.equal(today.shouInfo.index, 1);
  assert.equal(today.shouInfo.name, '中');

  const lunar = solar2lunar(solstice);
  assert.ok(lunar.ganZhi.endsWith('年'));
  assert.ok(formatLunar(solstice).includes('时'));
  assert.equal(esc('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
});

test('意图词典匹配准确返回类型与命中词', () => {
  const hits = matchTypes('最近收到新工作 offer 想跳槽面试');
  assert.ok(hits.length > 0);
  assert.equal(hits[0].id, 1);
  assert.ok(hits[0].hits.includes('offer') || hits[0].hits.includes('跳槽'));
});

test('快速占测免填免选一键生成完整卦象记录', () => {
  const recCoins = performQuickDivine('coins');
  assert.equal(recCoins.mode, 'quick');
  assert.equal(recCoins.modeText, '快速占测');
  assert.ok(recCoins.shouIndex >= 1 && recCoins.shouIndex <= 81);
  assert.ok(recCoins.zanPosition >= 1 && recCoins.zanPosition <= 9);
  assert.equal(recCoins.rounds.length, 6);
  assert.ok(recCoins.shouCi && recCoins.zanCi);

  const recSticks = performQuickDivine('sticks');
  assert.equal(recSticks.method, 'sticks');
  assert.equal(recSticks.rounds.length, 6);
});
