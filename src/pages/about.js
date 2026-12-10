/**
 * 关于太玄页 — 源流象数说明、五家注者介绍与长卷注释版入口
 */
import { esc } from '../core/lunar.js';

const ITEMS = [
  {
    title: '源流',
    content: '《太玄经》，西汉扬雄（字子云）仿《周易》而作，凡三方、九州、二十七部、八十一家（八十一首）、七百二十九赞。以三进制象数推演天地人三才消长，以别于《周易》之二进制。',
  },
  {
    title: '结构与首气',
    content: '全书自冬至起《中》首，每首主四日半，八十一首合七百二十九赞配周天三百六十五日又四分之一。一首九赞分三表：经（1、5、7）、纬（3、4、8）、杂（2、6、9），旦筮用经、夕筮用纬、中筮用杂。',
  },
  {
    title: '筮法',
    content: '揲蓍法取三十三策，别一挂小指，余三十二策中分左右，以三搜之，两揲归奇而得七、八、九，映射一、二、三画。前四揲定方州部家成首，后两揲定赞位，合六揲而成卦。亦提供三钱硬币法以便日常起卦。',
  },
  {
    title: '昼夜休咎',
    content: '阳首奇赞为昼、偶赞为夜；阴首偶赞为昼、奇赞为夜。逢昼为从（休），逢夜为违（咎）。三表各三赞，依从违格局定吉凶等次：三从为大休，三违为大咎，余为始中终之休咎消长。',
  },
];

const ANNOTATORS = [
  { name: '范望', era: '晋', source: '范望《太玄经解赞》', desc: '现存最早系统注释《太玄经》者，训诂精审，象数与义理并重。' },
  { name: '司马光', era: '北宋', source: '司马光《集注太玄经》', desc: '博采汉晋唐宋诸家之长而折衷以己见，为太玄注疏集大成之作。' },
  { name: '胡次和', era: '南宋', source: '胡次和《太玄集注》', desc: '辑自《永乐大典》，参校诸本异文，多补范望、司马光所未发。' },
  { name: '叶子奇', era: '明', source: '叶子奇《太玄本旨》', desc: '以宋明理学阐发玄旨，着重疏通《太玄》与《周易》之义理脉络。' },
  { name: '陈本礼', era: '清', source: '陈本礼《太玄阐秘》', desc: '融汇汉宋象数与音韵训诂，深入钩沉《太玄》历法与占筮秘旨。' },
];

export function renderAboutPage(el) {
  el.innerHTML = `
    <section class="hero-banner-card">
      <div class="hero-eyebrow">西汉扬雄 · 象数典籍</div>
      <div class="banner-name">关于太玄</div>
      <div class="banner-pos">完整收录 81 首 · 729 赞与测辞 · 405 条历代五家全注</div>
    </section>

    <div class="about-grid">
      ${ITEMS.map((it) => `
        <section class="card">
          <div class="section-title">${esc(it.title)}</div>
          <div style="font-size:14.5px;color:var(--text-secondary);line-height:1.8">${esc(it.content)}</div>
        </section>
      `).join('')}
    </div>

    <section class="card" style="margin-bottom:16px">
      <div class="section-title">历代五家全注</div>
      <div class="annotator-grid">
        ${ANNOTATORS.map((a) => `
          <div class="interp-card" style="margin-bottom:0">
            <div class="annot-source-row">
              <span class="annot-era-badge">${esc(a.era)}</span>
              <span class="annot-source">${esc(a.name)}</span>
            </div>
            <div style="font-size:12.5px;color:var(--gold);margin-bottom:6px">${esc(a.source)}</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.65">${esc(a.desc)}</div>
          </div>
        `).join('')}
      </div>
    </section>

    <section class="card">
      <div class="section-title">文献底本与长卷版</div>
      <div style="font-size:14px;color:var(--text-secondary);line-height:1.8;margin-bottom:14px">
        本应用依据扬雄《太玄经》通行本，参校司马光《集注太玄经》与黄宗羲《易学象数论·太玄蓍法》，全量校勘八十一首首辞、七百二十九赞辞测辞及五家全注。所有占筮与意图匹配均在本地浏览器完成，不上传任何隐私数据。
      </div>
      <a class="btn-outline" href="annotations.html" target="_blank" rel="noopener">打开独立长卷注释版（annotations.html）↗</a>
    </section>
  `;

  return { title: '关于太玄', backTitle: '关于太玄', tab: 'about', isSubPage: true };
}
