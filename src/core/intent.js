/**
 * 意图词典匹配引擎
 * 纯本地确定性匹配，支持一词多类型、长词加权与命中词返回
 */
import { WORD_TO_TYPE } from '../data/intent-dict.js';

const WORDS = Object.keys(WORD_TO_TYPE);

/**
 * 匹配用户输入文本对应的预测类型，按综合得分降序返回
 * @param {string} text
 * @returns {Array<{id: number, score: number, hits: string[]}>}
 */
export function matchTypes(text) {
  const cleaned = String(text || '').trim().toLowerCase();
  if (!cleaned) return [];

  const scoreMap = new Map();

  for (let i = 0; i < WORDS.length; i++) {
    const word = WORDS[i];
    if (cleaned.includes(word.toLowerCase())) {
      const typeIds = WORD_TO_TYPE[word];
      // 长词权重更高，多词命中叠加
      const weight = word.length * 2 + 1;
      for (let j = 0; j < typeIds.length; j++) {
        const id = typeIds[j];
        let entry = scoreMap.get(id);
        if (!entry) {
          entry = { id, score: 0, hits: [] };
          scoreMap.set(id, entry);
        }
        entry.score += weight;
        if (!entry.hits.includes(word)) {
          entry.hits.push(word);
        }
      }
    }
  }

  return Array.from(scoreMap.values()).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.hits.length !== a.hits.length) return b.hits.length - a.hits.length;
    return a.id - b.id;
  });
}
