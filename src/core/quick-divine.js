/**
 * 快速起卦服务 — 供首页一键快速入口与卜卦页快速模式复用
 */
import { divineByCoins, divineBySticks, judgeFortune } from './engine.js';
import { formatTime, generateId } from './lunar.js';
import { getShouCi, getZanCi, getZanCe } from '../data/shou-data.js';
import { store } from './store.js';

/**
 * 无需任何输入，一键起卦并写入历史，返回生成的占筮记录
 * @param {'coins'|'sticks'} method
 */
export function performQuickDivine(method = 'coins') {
  const rawResult = method === 'sticks' ? divineBySticks() : divineByCoins();
  const fortune = judgeFortune(rawResult);
  const { shou, zan } = rawResult;

  const record = {
    id: generateId('div'),
    time: Date.now(),
    timeStr: formatTime(new Date(), 'YYYY-MM-DD HH:mm'),
    question: '随心一占',
    method,
    methodText: method === 'sticks' ? '揲蓍法' : '硬币法',
    mode: 'quick',
    modeText: '快速占测',
    selectedTypeIds: [],
    selectedTypeNames: [],
    compositeName: '',
    typeInterpretations: [],
    shouName: shou.name,
    shouIndex: shou.index,
    shouXuan: shou.xuan,
    shouJiuTian: shou.jiuTian,
    shouYinYang: shou.yinYang,
    shouPosition: shou.position,
    shouDigits: shou.digits,
    shouCi: getShouCi(shou.index),
    zanName: zan.name,
    zanPosition: zan.position,
    zanWuxing: zan.wuxing,
    zanDayNight: zan.dayNight,
    zanXiuJiu: zan.xiuJiu,
    zanCi: getZanCi(shou.index, zan.position),
    zanCe: getZanCe(shou.index, zan.position),
    biaoType: rawResult.biao.type,
    fortuneLevel: fortune.level,
    fortuneDesc: fortune.desc,
    fortunePattern: fortune.pattern,
    rounds: rawResult.meta.rounds,
    fourFactors: rawResult.fourFactors,
    symbol: shou.symbol,
    note: '',
  };

  store.addRecord(record);
  return record;
}
