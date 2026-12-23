/**
 * 关于太玄页 — 源流象数说明、两种起卦方法详解、五家注者介绍与长卷注释版入口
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
    title: '昼夜休咎',
    content: '阳首奇赞为昼、偶赞为夜；阴首偶赞为昼、奇赞为夜。逢昼为从（休），逢夜为违（咎）。三表各三赞，依从违格局定吉凶等次：三从为大休，三违为大咎，余为始中终之休咎消长。',
  },
  {
    title: '四占要义',
    content: '占断之法合参「星、时、数、辞」四占：星观五行气运，时察四季节候，数明昼夜消长，辞读首辞、赞辞与测辞，并可参酌历代五家注释以体察进退之机。',
  },
];

const DIVINATION_METHODS = [
  {
    badge: '古法 · 三十三策',
    title: '揲蓍法（太玄正法）',
    subtitle: '依据扬雄《太玄经》与黄宗羲《易学象数论·太玄蓍法》实现',
    steps: [
      { step: '备策挂一', text: '取蓍草三十三策，先别取一策挂于左手小指间不用，余三十二策入揲。' },
      { step: '第一揲（分二、揲三、归奇）', text: '将三十二策信手分为左右两堆；左右各以三策为单位数之（三三搜之），余 1 或 2 策（整除记为 3 策）归奇于扐，从三十二策中减去两堆余数之和。' },
      { step: '第二揲（再分、再揲、再归奇）', text: '将剩余策数再次信手分为左右两堆，同样各以三搜之，减去两堆余数之和。' },
      { step: '除三定画', text: '将最后剩余策数除以 3，必得 7、8、9 之一：得 7 为「一画（—）」，得 8 为「二画（--）」，得 9 为「三画（---）」。' },
      { step: '六揲成卦', text: '重复以上步骤共六次：前四揲依次定「方、州、部、家」四画成首（1~81 首）；后两揲定「赞·高位」与「赞·低位」，按 (高位−1)×3+低位 得出初一至上九之赞。' },
    ],
  },
  {
    badge: '今法 · 三钱六掷',
    title: '铜钱法（硬币起卦）',
    subtitle: '以三枚铜钱代蓍草，便于日常起卦，流程同样遵循六揲定首定赞',
    steps: [
      { step: '备钱立意', text: '取三枚相同铜钱（或硬币），约定有字一面为「阳」，背面花纹为「阴」，静心默念所问之事。' },
      { step: '摇钱掷出', text: '双掌合拢轻摇三枚铜钱，自然掷落桌面，观察三枚钱币的阴阳正反组合。' },
      { step: '数阳定画', text: '依出现「阳面」的枚数映射太玄三画：0 阳或 1 阳记为「一画（—）」，2 阳记为「二画（--）」，3 阳记为「三画（---）」。' },
      { step: '六掷成卦', text: '连续掷六次：第一至四掷依次定「方、州、部、家」得八十一首之一；第五、六掷定「赞·高位」与「赞·低位」得九赞之一。' },
      { step: '查表断占', text: '由首序阴阳与赞位定昼夜休咎，再依所落「经 / 纬 / 杂」三表从违格局断吉凶，并结合首辞、赞辞、测辞及五家注综合参悟。' },
    ],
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

    <section class="card" style="margin-bottom:16px">
      <div class="section-title">两种起卦方法与步骤</div>
      <div class="method-guide-grid">
        ${DIVINATION_METHODS.map((m) => `
          <div class="method-guide-card">
            <div class="method-guide-head">
              <span class="tag tag-gold">${esc(m.badge)}</span>
              <h3 class="method-guide-title">${esc(m.title)}</h3>
              <div class="method-guide-sub">${esc(m.subtitle)}</div>
            </div>
            <ol class="method-step-list">
              ${m.steps.map((s, idx) => `
                <li class="method-step-item">
                  <span class="method-step-num">${idx + 1}</span>
                  <div class="method-step-body">
                    <div class="method-step-name">${esc(s.step)}</div>
                    <div class="method-step-text">${esc(s.text)}</div>
                  </div>
                </li>
              `).join('')}
            </ol>
          </div>
        `).join('')}
      </div>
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
      <a class="btn-outline" href="browse/" target="_blank" rel="noopener">典籍总览静态页 ↗</a>
    </section>
  `;

  return { title: '关于太玄', backTitle: '关于太玄', tab: 'about', isSubPage: true };
}
