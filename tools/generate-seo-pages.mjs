/**
 * SEO 静态页生成脚本
 *
 * 以 src/data 与 src/core/engine 为单一数据源，生成可被搜索引擎与 AI 爬虫
 * 直接抓取的静态页面：81 首详情、典籍总览、关于、起卦方法，并同步输出
 * robots.txt、sitemap.xml、llms.txt、llms-full.txt。
 *
 * 站点经 GitHub Pages 自定义域名 https://tx.ayok.owo.name 部署（CNAME 文件），
 * 全部 canonical 与 sitemap 地址按该域名生成；更换域名时只改 SITE_URL 并同步 CNAME。
 * 运行：node tools/generate-seo-pages.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getBiao, getShouInfo, renderShouSvg, zanDayNight, zanXiuJiu, ZAN_POSITIONS, ZAN_WUXING } from '../src/core/engine.js';
import { esc } from '../src/core/lunar.js';
import { ANNOTATOR_INFO, getAnnotations } from '../src/data/annotations.js';
import { TAIXUAN_DATA } from '../src/data/shou-data.js';

const SITE_URL = 'https://tx.ayok.owo.name';
const SITE_NAME = '太玄经';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OG_IMAGE = `${SITE_URL}/assets/images/og-default.jpg`;

let lastmod;
try {
  lastmod = execFileSync('git', ['log', '-1', '--format=%cs'], { cwd: ROOT, encoding: 'utf8' }).trim();
} catch {
  lastmod = '';
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) lastmod = new Date().toISOString().slice(0, 10);

const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function cnNum(n) {
  if (n < 10) return CN_DIGITS[n];
  if (n < 20) return `十${n % 10 ? CN_DIGITS[n % 10] : ''}`;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${CN_DIGITS[tens]}十${ones ? CN_DIGITS[ones] : ''}`;
}

const ANNOTATOR_NAMES = ANNOTATOR_INFO.map((a) => a.name).join('、');

const STATIC_CSS = `
:root{--bg:#fbf7ec;--surface:#fffdf6;--ink:#1a1815;--muted:#6b6559;--rule:#d8cbb2;--accent:#8b1a1a;--gold:#8a6d2f;--header:#23202b;--header-ink:#efe8d8}
@media (prefers-color-scheme:dark){:root{--bg:#14131a;--surface:#1d1c26;--ink:#e8e2d4;--muted:#a79f8d;--rule:#3d3a4a;--accent:#d88a7a;--gold:#d4b26a;--header:#0e0d14}}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:'Songti SC','STSong','SimSun',serif;line-height:1.85;font-size:16px}
a{color:var(--accent)}a:hover{text-decoration:none}
.site-header{background:var(--header);color:var(--header-ink);padding:.9rem 1.2rem}
.site-header .inner{max-width:880px;margin:0 auto;display:flex;flex-wrap:wrap;gap:.4rem 1.1rem;align-items:center;justify-content:space-between}
.brand{color:var(--header-ink);text-decoration:none;font-family:'Kaiti SC','STKaiti','KaiTi',serif;font-size:1.35rem;letter-spacing:.08em}
.site-nav a{color:var(--header-ink);text-decoration:none;font-size:.9rem;margin-left:1rem}
.site-nav a:hover{text-decoration:underline}
.wrap{max-width:880px;margin:0 auto;padding:1.6rem 1.2rem 3rem}
.breadcrumb{font-size:.82rem;color:var(--muted);margin-bottom:1rem}
.breadcrumb a{color:var(--muted)}
h1{font-family:'Kaiti SC','STKaiti','KaiTi',serif;font-size:2.1rem;margin:.2rem 0 .4rem;letter-spacing:.04em}
h2{font-family:'Kaiti SC','STKaiti','KaiTi',serif;font-size:1.4rem;border-bottom:2px solid var(--rule);padding-bottom:.35rem;margin:2.2rem 0 1rem}
h3{font-size:1.08rem;margin:1.6rem 0 .5rem;color:var(--accent)}
.meta-line{color:var(--muted);font-size:.9rem;margin-bottom:1rem}
.lead{font-size:1.02rem}
.symbol{text-align:center;margin:1.2rem 0;color:var(--gold)}
blockquote{margin:1rem 0;padding:.7rem 1.1rem;background:var(--surface);border:1px solid var(--rule);border-left:5px solid var(--accent);font-size:1.05rem}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:.92rem;background:var(--surface)}
th{background:var(--header);color:var(--header-ink);padding:.45rem .6rem;text-align:left;font-weight:600;white-space:nowrap}
td{padding:.45rem .6rem;border-bottom:1px solid var(--rule);vertical-align:top}
.zan-name{font-weight:700;white-space:nowrap}
.annot{background:var(--surface);border:1px solid var(--rule);border-radius:6px;padding:1rem 1.2rem;margin-bottom:1rem}
.annot .source{font-size:.8rem;color:var(--muted)}
.shou-list{columns:2;column-gap:2rem;padding-left:1.2rem}
.shou-list li{break-inside:avoid;margin-bottom:.35rem}
@media (max-width:640px){.shou-list{columns:1}h1{font-size:1.7rem}}
.pager{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:space-between;margin:2.4rem 0 0;padding-top:1.2rem;border-top:2px solid var(--rule)}
.pager a{text-decoration:none;border:1px solid var(--rule);border-radius:4px;padding:.45rem .9rem;background:var(--surface)}
ol.steps li{margin-bottom:.7rem}
.faq-q{font-weight:700}
.site-footer{border-top:1px solid var(--rule);padding:1.6rem 1.2rem;color:var(--muted);font-size:.85rem}
.site-footer .inner{max-width:880px;margin:0 auto}
.btn-app{display:inline-block;margin-top:1rem;border:1px solid var(--accent);border-radius:4px;padding:.5rem 1.1rem;text-decoration:none;background:var(--surface)}
`;

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function head({ title, description, canonical, type = 'website', pageLd = null }) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="theme-color" content="#181829">
<link rel="icon" href="${SITE_URL}/icon.svg" type="image/svg+xml">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:locale" content="zh_CN">
<meta property="og:type" content="${esc(type)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="太玄经 · 八十一首与五家全注">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${OG_IMAGE}">
<style>${STATIC_CSS}</style>
${pageLd ? jsonLd(pageLd) : ''}
</head>`;
}

function siteHeader() {
  return `<header class="site-header">
  <div class="inner">
    <a class="brand" href="${SITE_URL}/">玄 太玄经</a>
    <nav class="site-nav" aria-label="主导航">
      <a href="${SITE_URL}/">首页</a>
      <a href="${SITE_URL}/browse/">典籍总览</a>
      <a href="${SITE_URL}/#/divine">起卦占筮</a>
      <a href="${SITE_URL}/annotations.html">长卷注释</a>
      <a href="${SITE_URL}/about/">关于太玄</a>
    </nav>
  </div>
</header>`;
}

function siteFooter() {
  return `<footer class="site-footer">
  <div class="inner">
    <p>底本参校司马光《集注太玄经》与黄宗羲《易学象数论·太玄蓍法》。数据范围：81 首、729 赞、测辞与 ${ANNOTATOR_INFO.length * 81} 条五家全注（${ANNOTATOR_NAMES}）。页面更新时间：${lastmod}。</p>
    <p><a href="${SITE_URL}/">太玄经研读站首页</a> · <a href="${SITE_URL}/browse/">典籍总览</a> · <a href="${SITE_URL}/annotations.html">长卷注释版</a></p>
  </div>
</footer>`;
}

function breadcrumb(items) {
  const parts = items.map((it, i) =>
    i === items.length - 1
      ? `<span aria-current="page">${esc(it.name)}</span>`
      : `<a href="${esc(it.url)}">${esc(it.name)}</a>`,
  );
  return `<nav class="breadcrumb" aria-label="面包屑">${parts.join(' › ')}</nav>`;
}

function websiteNode() {
  return { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: `${SITE_URL}/`, inLanguage: 'zh-CN' };
}

function breadcrumbLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      ...(i < items.length - 1 ? { item: it.url } : {}),
    })),
  };
}

function shouCanonical(index) {
  return `${SITE_URL}/shou/${index}/`;
}

function renderShouPage(shou) {
  const info = getShouInfo(shou.index);
  const annots = getAnnotations(shou.index);
  const title = `太玄经第${cnNum(shou.index)}首·${shou.name}首 ${shou.ci} | 太玄经`;
  const description = `扬雄《太玄经》第${shou.index}首「${shou.name}」：${shou.ci} 本首含九赞与测辞，并附${ANNOTATOR_NAMES}五家全注。`;
  const canonical = shouCanonical(shou.index);
  const crumbs = [
    { name: '首页', url: `${SITE_URL}/` },
    { name: '典籍总览', url: `${SITE_URL}/browse/` },
    { name: `第${shou.index}首·${shou.name}`, url: canonical },
  ];

  const zanRows = ZAN_POSITIONS.map((zp) => {
    const z = shou.zan.find((item) => item.pos === zp.index);
    const biao = getBiao(zp.index);
    return `<tr>
      <td class="zan-name">${esc(zp.name)}</td>
      <td>${esc(ZAN_WUXING[zp.index])}</td>
      <td>${esc(biao.type)}表</td>
      <td>${esc(zanDayNight(shou.index, zp.index))}</td>
      <td>${esc(zanXiuJiu(shou.index, zp.index))}</td>
      <td>${esc(z ? z.ci : '')}</td>
      <td>${esc(z ? z.ce : '')}</td>
    </tr>`;
  }).join('\n');

  const annotSections = annots.map((a) => `
    <section class="annot">
      <h3>${esc(a.source)}（${esc(a.era)}）</h3>
      ${a.quote ? `<blockquote>${esc(a.quote)}</blockquote>` : ''}
      <p>${esc(a.gloss)}</p>
      <p class="source">辑自${esc(a.loc)}</p>
    </section>`).join('\n');

  const prev = shou.index > 1 ? TAIXUAN_DATA[shou.index - 2] : null;
  const next = shou.index < 81 ? TAIXUAN_DATA[shou.index] : null;

  const pageLd = {
    '@context': 'https://schema.org',
    '@graph': [
      websiteNode(),
      {
        '@type': 'Article',
        headline: `《太玄经》第${shou.index}首「${shou.name}」`,
        description,
        inLanguage: 'zh-CN',
        author: { '@type': 'Person', name: '扬雄', alternateName: '子云', description: '西汉文学家、哲学家，《太玄经》作者' },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
        mainEntityOfPage: canonical,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      breadcrumbLd(crumbs),
    ],
  };

  return `${head({ title, description, canonical, type: 'article', pageLd })}
<body>
${siteHeader()}
<main class="wrap">
  ${breadcrumb(crumbs)}
  <h1>第${shou.index}首 · ${esc(shou.name)}</h1>
  <p class="meta-line">${esc(info.xuan)} · ${esc(info.jiuTian)} · ${esc(info.yinYang)}首 · 方${info.fang} 州${info.zhou} 部${info.bu} 家${info.jia} · 第${cnNum(shou.index)}首</p>
  <div class="symbol">${renderShouSvg(info.digits, { width: 140, height: 90, strokeWidth: 7 })}</div>
  <p class="lead">《太玄经》第${shou.index}首「${esc(shou.name)}」属${esc(info.xuan)}，为${esc(info.yinYang)}首，隶属${esc(info.jiuTian)}。首辞为「${esc(shou.ci)}」。本页收录本首首辞、九赞、测辞及${ANNOTATOR_NAMES}五家全注。</p>

  <h2>首辞</h2>
  <blockquote>${esc(shou.ci)}</blockquote>

  <h2>九赞与测辞</h2>
  <div class="table-wrap">
    <table>
      <thead><tr><th>赞位</th><th>五行</th><th>三表</th><th>昼夜</th><th>休咎</th><th>赞辞</th><th>测曰</th></tr></thead>
      <tbody>
${zanRows}
      </tbody>
    </table>
  </div>

  <h2>五家全注</h2>
${annotSections}

  <a class="btn-app" href="${SITE_URL}/#/shou/${shou.index}">进入占卜应用研读本首</a>

  <nav class="pager" aria-label="首序导航">
    <span>${prev ? `<a href="${shouCanonical(prev.index)}">‹ 第${prev.index}首·${esc(prev.name)}</a>` : ''}</span>
    <a href="${SITE_URL}/browse/">典籍总览</a>
    <span>${next ? `<a href="${shouCanonical(next.index)}">第${next.index}首·${esc(next.name)} ›</a>` : ''}</span>
  </nav>
</main>
${siteFooter()}
</body>
</html>
`;
}

function renderBrowsePage() {
  const title = '太玄经典籍总览：八十一首、729赞索引 | 太玄经';
  const description = '扬雄《太玄经》八十一首总览：天玄、地玄、人玄三玄，九州九天，每首含首辞、九赞与测辞，附范望、司马光、胡次和、叶子奇、陈本礼五家全注。';
  const canonical = `${SITE_URL}/browse/`;
  const crumbs = [
    { name: '首页', url: `${SITE_URL}/` },
    { name: '典籍总览', url: canonical },
  ];

  const sections = [];
  for (let fang = 1; fang <= 3; fang += 1) {
    for (let zhou = 1; zhou <= 3; zhou += 1) {
      const list = TAIXUAN_DATA.filter((s) => {
        const info = getShouInfo(s.index);
        return info.fang === fang && info.zhou === zhou;
      });
      const xuanName = getShouInfo(list[0].index).xuan;
      const items = list.map((s) =>
        `<li><a href="${shouCanonical(s.index)}">第${s.index}首·${esc(s.name)}</a>：${esc(s.ci)}</li>`,
      ).join('\n');
      sections.push(`<h2>${esc(xuanName)} · 第${cnNum(zhou)}州</h2>\n<ul class="shou-list">\n${items}\n</ul>`);
    }
  }

  const pageLd = {
    '@context': 'https://schema.org',
    '@graph': [
      websiteNode(),
      {
        '@type': 'CollectionPage',
        name: '太玄经典籍总览',
        description,
        inLanguage: 'zh-CN',
        url: canonical,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'ItemList',
        name: '太玄经八十一首',
        numberOfItems: 81,
        itemListElement: TAIXUAN_DATA.map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `第${s.index}首·${s.name}`,
          url: shouCanonical(s.index),
        })),
      },
      breadcrumbLd(crumbs),
    ],
  };

  return `${head({ title, description, canonical, pageLd })}
<body>
${siteHeader()}
<main class="wrap">
  ${breadcrumb(crumbs)}
  <h1>典籍总览 · 八十一首</h1>
  <p class="lead">《太玄经》由西汉扬雄仿《周易》而作，全书分天玄、地玄、人玄三玄，九州、二十七部、八十一首，每首九赞，共七百二十九赞。八十一首自冬至起《中》首，每首主四日半，合三百六十五日又四分之一，与周天相配。每首可查首辞、九赞、测辞，并附晋范望、北宋司马光、南宋胡次和、明叶子奇、清陈本礼五家全注。</p>
  <p>需要整卷并览注释，可阅读<a href="${SITE_URL}/annotations.html">长卷注释版</a>；需要全文检索与起卦交互，可使用<a href="${SITE_URL}/">在线研读应用</a>。</p>
${sections.join('\n')}
</main>
${siteFooter()}
</body>
</html>
`;
}

const ABOUT_ITEMS = [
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

const FAQ_ITEMS = [
  {
    question: '太玄经如何起卦？',
    answer: '太玄经起卦共六揲：前四揲依次定方、州、部、家四画，合成八十一首之一；后两揲定赞的高位与低位，得出初一至上九之一赞。所用方法有揲蓍法与铜钱法两种，六揲的定首定赞规则相同。',
  },
  {
    question: '揲蓍法的步骤是什么？',
    answer: `${DIVINATION_METHODS[0].steps.map((s) => `${s.step}：${s.text}`).join(' ')}`,
  },
  {
    question: '铜钱法如何起卦？',
    answer: `${DIVINATION_METHODS[1].steps.map((s) => `${s.step}：${s.text}`).join(' ')}`,
  },
  {
    question: '太玄经有多少首、多少赞？',
    answer: '《太玄经》共八十一首、七百二十九赞。八十一首分天玄、地玄、人玄三玄，每玄二十七首；每首九赞，九赞分为经、纬、杂三表。',
  },
  {
    question: '太玄经与周易是什么关系？',
    answer: '扬雄仿《周易》作《太玄经》，以三进制象数（每画三值）推演天地人三才的消长，与《周易》的二进制（每爻二值）构成对照。太玄八十一首与周易六十四卦在体例上相互对应，如首以中孚、复、屯等卦气为序。',
  },
  {
    question: '今日值首如何推算？',
    answer: '太玄以冬至起《中》首为首气起点，八十一首均分周天三百六十五又四分之一日，每首约主四日半。本站首页按冬至为起点的历算显示今日值首与当前时辰的旦、中、夕三表。',
  },
];

function faqLd(items) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

function methodSections() {
  return DIVINATION_METHODS.map((m) => `
  <h2>${esc(m.title)}</h2>
  <p>${esc(m.subtitle)}。</p>
  <ol class="steps">
    ${m.steps.map((s) => `<li><strong>${esc(s.step)}：</strong>${esc(s.text)}</li>`).join('\n    ')}
  </ol>`).join('\n');
}

function faqSections(items) {
  return items.map((f) => `
  <h3 class="faq-q">${esc(f.question)}</h3>
  <p>${esc(f.answer)}</p>`).join('\n');
}

function renderAboutPage() {
  const title = '关于太玄：扬雄《太玄经》源流、结构与起卦方法 | 太玄经';
  const description = '介绍西汉扬雄《太玄经》的源流、八十一首与七百二十九赞的结构、首气与三表规则、昼夜休咎判定、揲蓍法与铜钱法起卦步骤，以及范望、司马光、胡次和、叶子奇、陈本礼五家全注。';
  const canonical = `${SITE_URL}/about/`;
  const crumbs = [
    { name: '首页', url: `${SITE_URL}/` },
    { name: '关于太玄', url: canonical },
  ];

  const pageLd = {
    '@context': 'https://schema.org',
    '@graph': [
      websiteNode(),
      {
        '@type': 'Book',
        name: '太玄经',
        alternateName: '太玄',
        author: { '@type': 'Person', name: '扬雄', alternateName: '子云', description: '西汉文学家、哲学家' },
        inLanguage: 'zh-CN',
        description: '西汉扬雄仿《周易》而作，八十一首、七百二十九赞，以三进制象数推演三才消长。',
      },
      faqLd(FAQ_ITEMS),
      breadcrumbLd(crumbs),
    ],
  };

  const annotatorCards = ANNOTATOR_INFO.map((a) => `
    <section class="annot">
      <h3>${esc(a.source)}（${esc(a.era)}）</h3>
      <p class="source">底本来源：${esc(a.loc)}</p>
    </section>`).join('\n');

  return `${head({ title, description, canonical, type: 'article', pageLd })}
<body>
${siteHeader()}
<main class="wrap">
  ${breadcrumb(crumbs)}
  <h1>关于太玄</h1>
  <p class="lead">本页介绍《太玄经》的源流、结构与占法。本站收录全部八十一首首辞、七百二十九赞与测辞，以及晋范望、北宋司马光、南宋胡次和、明叶子奇、清陈本礼五家全注共四百零五条。</p>

${ABOUT_ITEMS.map((it) => `<h2>${esc(it.title)}</h2>\n  <p>${esc(it.content)}</p>`).join('\n')}
${methodSections()}

  <h2>历代五家全注</h2>
${annotatorCards}

  <h2>常见问题</h2>
${faqSections(FAQ_ITEMS)}

  <h2>文献底本与长卷版</h2>
  <p>本应用依据扬雄《太玄经》通行本，参校司马光《集注太玄经》与黄宗羲《易学象数论·太玄蓍法》，全量校勘八十一首首辞、七百二十九赞辞测辞及五家全注。所有占筮与意图匹配均在本地浏览器完成，不上传任何隐私数据。</p>
  <p><a class="btn-app" href="${SITE_URL}/annotations.html">打开独立长卷注释版（annotations.html）</a></p>
</main>
${siteFooter()}
</body>
</html>
`;
}

function renderDivinePage() {
  const title = '太玄经起卦方法：揲蓍法与铜钱法步骤 | 太玄经';
  const description = '太玄经起卦方法说明：揲蓍法三十三策挂一、分二揲三归奇的完整步骤，铜钱法三枚铜钱六掷的定画规则，以及六揲定首定赞与三表从违的判定方法。';
  const canonical = `${SITE_URL}/divine/`;
  const crumbs = [
    { name: '首页', url: `${SITE_URL}/` },
    { name: '起卦占筮', url: canonical },
  ];
  const items = FAQ_ITEMS.slice(0, 4);

  const pageLd = {
    '@context': 'https://schema.org',
    '@graph': [
      websiteNode(),
      {
        '@type': 'WebApplication',
        name: '太玄经起卦占筮',
        url: canonical,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web',
        inLanguage: 'zh-CN',
        description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
      },
      faqLd(items),
      breadcrumbLd(crumbs),
    ],
  };

  return `${head({ title, description, canonical, pageLd })}
<body>
${siteHeader()}
<main class="wrap">
  ${breadcrumb(crumbs)}
  <h1>起卦占筮 · 两种起卦方法</h1>
  <p class="lead">太玄起卦共六揲：前四揲定首，后两揲定赞。揲蓍法以三十三策揲算，铜钱法以三枚铜钱六掷代揲。本页说明两种方法的完整步骤；实际起卦可在<a href="${SITE_URL}/#/divine">在线占卜应用</a>中完成，支持自动六揲与手动逐揲。</p>
${methodSections()}

  <h2>定首与定赞</h2>
  <p>六揲所得六个三值依次记为方、州、部、家、赞高位、赞低位。方为一至三定天玄、地玄、人玄；逐级合成八十一首之一。赞位按「（高位−1）×3＋低位」得初一至上九。赞位再归经、纬、杂三表：经表为初一、次五、次七，纬表为次三、次四、次八，杂表为次二、次六、上九。</p>

  <h2>三表从违与休咎</h2>
  <p>阳首奇数赞为昼、偶数赞为夜，阴首与之相反；逢昼为从（休），逢夜为违（咎）。本表三赞全从为大休，全违为大咎，其余为始、中、终不同组合的休咎消长。完整断法须合参首辞、赞辞、测辞与五家注释，见各首静态页与应用内解读。</p>

  <h2>常见问题</h2>
${faqSections(items)}

  <p><a class="btn-app" href="${SITE_URL}/#/divine">进入在线起卦应用</a></p>
</main>
${siteFooter()}
</body>
</html>
`;
}

const ALLOW_SEARCH_AGENTS = ['PerplexityBot', 'Perplexity-User', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User'];
const DISALLOW_TRAINING_AGENTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot', 'cohere-training-data-crawler', 'Amazonbot'];

function renderRobots() {
  const lines = [
    '# 太玄经研读站 robots.txt',
    '# 全站允许主流搜索引擎抓取；AI 搜索型爬虫开放，训练型爬虫禁止。',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /taixuan-jing/',
    '',
    '# AI 搜索引用型爬虫：允许',
    ...ALLOW_SEARCH_AGENTS.flatMap((ua) => [`User-agent: ${ua}`, 'Allow: /', '']),
    '# AI 训练型爬虫：禁止',
    ...DISALLOW_TRAINING_AGENTS.flatMap((ua) => [`User-agent: ${ua}`, 'Disallow: /', '']),
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ];
  return lines.join('\n');
}

function renderSitemap() {
  const entries = [
    { loc: `${SITE_URL}/`, priority: '1.0' },
    { loc: `${SITE_URL}/browse/`, priority: '0.9' },
    { loc: `${SITE_URL}/about/`, priority: '0.8' },
    { loc: `${SITE_URL}/divine/`, priority: '0.8' },
    { loc: `${SITE_URL}/annotations.html`, priority: '0.8' },
    ...TAIXUAN_DATA.map((s) => ({ loc: shouCanonical(s.index), priority: '0.7' })),
  ];
  const body = entries.map((e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${e.priority}</priority>
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

function renderLlms() {
  const shouLinks = TAIXUAN_DATA.map((s) =>
    `- [第${s.index}首·${s.name}](${shouCanonical(s.index)}): ${s.ci}`,
  ).join('\n');
  const faqLines = FAQ_ITEMS.map((f) => `- **${f.question}** ${f.answer}`).join('\n');
  return `# 太玄经 · 象数占筮与五家全注

> 西汉扬雄《太玄经》在线研读站：完整收录八十一首首辞、七百二十九赞与测辞，附范望、司马光、胡次和、叶子奇、陈本礼五家全注共 405 条，并提供揲蓍法与铜钱法的在线起卦应用。

## 典籍研读

- [太玄经首页](${SITE_URL}/): 今日值首、首气推算与功能入口
- [典籍总览](${SITE_URL}/browse/): 三玄九州八十一首索引，每首含首辞、九赞、测辞与五家全注
- [长卷注释版](${SITE_URL}/annotations.html): 八十一首整卷并览的独立长页，含全部五家注

## 八十一首

${shouLinks}

## 起卦方法

- [起卦占筮说明](${SITE_URL}/divine/): 揲蓍法三十三策的完整步骤、铜钱法六掷定画规则、三表从违判定
- [关于太玄](${SITE_URL}/about/): 源流、结构与首气、昼夜休咎、四占要义、五家注者介绍

## 核心概念

- 首气：冬至起《中》首，八十一首配周天三百六十五又四分之一日，每首约主四日半
- 三表：每首九赞分经（初一、次五、次七）、纬（次三、次四、次八）、杂（次二、次六、上九）三表，旦筮用经、夕筮用纬、中筮用杂
- 昼夜休咎：阳首奇昼偶夜，阴首奇夜偶昼；逢昼为从（休），逢夜为违（咎）；三表全从为大休，全违为大咎
- 四占：星、时、数、辞合参，星观五行气运，时察四季节候，数明昼夜消长，辞读首辞、赞辞与测辞

## 常见问题

${faqLines}

## 数据与来源

- 底本：扬雄《太玄经》通行本，参校司马光《集注太玄经》与黄宗羲《易学象数论·太玄蓍法》
- 五家全注：范望《太玄经解赞》、司马光《集注太玄经》、胡次和《太玄集注》、叶子奇《太玄本旨》、陈本礼《太玄阐秘》
- 本站为纯静态站点，占筮与检索均在本地浏览器完成，不上传用户数据
- 整卷文本见 llms-full.txt（八十一首首辞、九赞、测辞及五家注全文汇总）
`;
}

function renderLlmsFull() {
  const parts = [
    '# 太玄经 · 八十一首与五家全注全文',
    '',
    '> 西汉扬雄《太玄经》八十一首首辞、七百二十九赞、测辞及五家全注（范望、司马光、胡次和、叶子奇、陈本礼）全文汇总。',
    '',
  ];
  for (const shou of TAIXUAN_DATA) {
    const info = getShouInfo(shou.index);
    parts.push(`## 第${shou.index}首·${shou.name}`, '');
    parts.push(`归属：${info.xuan}，${info.yinYang}首，${info.jiuTian}，方${info.fang}州${info.zhou}部${info.bu}家${info.jia}。`, '');
    parts.push(`首辞：${shou.ci}`, '');
    parts.push('### 九赞与测辞', '');
    for (const z of shou.zan) {
      const biao = getBiao(z.pos);
      parts.push(`- ${z.name}（${biao.type}表，${zanDayNight(shou.index, z.pos)}，${zanXiuJiu(shou.index, z.pos)}，${ZAN_WUXING[z.pos]}）：${z.ci} 测曰：${z.ce}`);
    }
    parts.push('', '### 五家全注', '');
    for (const a of getAnnotations(shou.index)) {
      parts.push(`#### ${a.source}（${a.era}）`, '');
      if (a.quote) parts.push(`> ${a.quote}`, '');
      parts.push(a.gloss, '');
      parts.push(`（辑自${a.loc}）`, '');
    }
  }
  return `${parts.join('\n')}\n`;
}

function writePage(relPath, html) {
  const abs = join(ROOT, relPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, html, 'utf8');
}

function main() {
  for (const dir of ['shou', 'browse', 'about', 'divine']) {
    rmSync(join(ROOT, dir), { recursive: true, force: true });
  }

  for (const shou of TAIXUAN_DATA) {
    writePage(join('shou', String(shou.index), 'index.html'), renderShouPage(shou));
  }
  writePage(join('browse', 'index.html'), renderBrowsePage());
  writePage(join('about', 'index.html'), renderAboutPage());
  writePage(join('divine', 'index.html'), renderDivinePage());

  writeFileSync(join(ROOT, 'robots.txt'), renderRobots(), 'utf8');
  writeFileSync(join(ROOT, 'sitemap.xml'), renderSitemap(), 'utf8');
  writeFileSync(join(ROOT, 'llms.txt'), renderLlms(), 'utf8');
  writeFileSync(join(ROOT, 'llms-full.txt'), renderLlmsFull(), 'utf8');

  console.log(`SEO pages generated: 81 shou + browse + about + divine; robots.txt, sitemap.xml, llms.txt, llms-full.txt (lastmod ${lastmod})`);
}

main();
