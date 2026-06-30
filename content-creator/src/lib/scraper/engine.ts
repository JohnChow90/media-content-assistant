/**
 * 热点数据爬虫引擎
 *
 * 支持从多个平台爬取实时热点数据：微博热搜、百度热搜、知乎热榜。
 * 服务端运行，带 10 分钟 TTL 缓存，各源独立执行互不阻塞。
 */

import type { HotTopic } from '@/lib/types';

// ─── 缓存 ────────────────────────────────────────────────────────────────────

interface CacheEntry {
  data: HotTopic[];
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 10 * 60 * 1000;

function cached(source: string): HotTopic[] | null {
  const e = cache.get(source);
  return e && Date.now() - e.timestamp < CACHE_TTL ? e.data : null;
}

function cacheSet(source: string, data: HotTopic[]): void {
  cache.set(source, { data, timestamp: Date.now() });
}

// ─── 工具 ────────────────────────────────────────────────────────────────────

function genId(pref: string): string {
  return `${pref}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchTO(url: string, opts: RequestInit = {}, ms = 8000): Promise<Response> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...opts, signal: c.signal }); }
  finally { clearTimeout(t); }
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36';

function stripHtml(s: string): string {
  return s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
}

const CATEGORY_MAP: [RegExp, string][] = [
  [/AI|人工智能|大模型|ChatGPT|GPT|DeepSeek|模型|算法|云计算/i, '科技'],
  [/股票|A股|港股|美股|基金|理财|银行|保险|经济|GDP|CPI|降息/i, '财经'],
  [/电影|电视剧|综艺|明星|演员|歌手|音乐|演唱|游戏|电竞|动漫/i, '娱乐'],
  [/高考|中考|考研|大学|教育|学校|教师|学生|考试|招生/i, '教育'],
  [/医院|疫情|疫苗|药品|病毒|医生|健康|养生|健身/i, '健康'],
  [/足球|篮球|NBA|CBA|世界杯|奥运|网球|乒乓|冠军|比赛/i, '体育'],
  [/航天|空间站|卫星|火箭|NASA|科学|研究|论文|诺贝/i, '科技'],
  [/汽车|新能源|电池|电车|充电|特斯拉|比亚迪/i, '科技'],
  [/政策|外交|国际|战争|冲突|军事|国防/i, '社会'],
];

function guessCategory(title: string): string {
  for (const [re, cat] of CATEGORY_MAP) {
    if (re.test(title)) return cat;
  }
  return '社会';
}

// ─── 微博热搜 ────────────────────────────────────────────────────────────────

async function scrapeWeibo(): Promise<HotTopic[]> {
  const hit = cached('weibo');
  if (hit) return hit;

  try {
    const r = await fetchTO('https://weibo.com/ajax/side/hotSearch', {
      headers: {
        'User-Agent': UA,
        Accept: 'application/json, text/plain, */*',
        Referer: 'https://weibo.com/hot/search',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const list: unknown[] = j?.data?.realtime || j?.data?.band_list || [];
    if (!Array.isArray(list) || !list.length) throw new Error('空数据');
    const now = new Date().toISOString();
    const topics: HotTopic[] = (list as Record<string, unknown>[]).slice(0, 30).map((x: Record<string, unknown>, i: number) => {
      const t = String(x.word || x.note || '');
      return {
        id: genId('wb'), title: t, summary: t, source: '微博热搜',
        platform: 'weibo', heat: Math.max(1000, 100000 - i * 2000 - Math.random() * 500),
        category: guessCategory(t),
        url: `https://s.weibo.com/weibo?q=${encodeURIComponent(t)}`,
        createdAt: now, tags: [String(x.category || '热搜')].filter(Boolean),
      };
    });
    cacheSet('weibo', topics);
    return topics;
  } catch (e) { console.error('[Weibo]', e); return []; }
}

// ─── 百度热搜 ────────────────────────────────────────────────────────────────

async function scrapeBaidu(): Promise<HotTopic[]> {
  const hit = cached('baidu');
  if (hit) return hit;

  try {
    const r = await fetchTO('https://top.baidu.com/board?tab=realtime', {
      headers: { 'User-Agent': UA },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const html = await r.text();

    // 尝试从内嵌 JSON 解析
    const dm = html.match(/<!--s-data:(\{[\s\S]*?\})-->/);
    if (dm) {
      try {
        const d = JSON.parse(dm[1]);
        const cards: unknown[] = d?.data?.cards?.[0]?.content || [];
        const cardList = cards as Record<string, unknown>[];
        const now = new Date().toISOString();
        const topics: HotTopic[] = cardList
          .filter((c) => c.word || c.query)
          .slice(0, 30)
          .map((c, i) => {
            const t = String(c.word || c.query || '');
            return {
              id: genId('bd'), title: t, summary: String(c.desc || t),
              source: '百度热搜', platform: 'baidu',
              heat: Math.max(1000, 100000 - i * 1500), category: guessCategory(t),
              url: `https://www.baidu.com/s?wd=${encodeURIComponent(t)}`,
              createdAt: now, tags: [(c as Record<string, string>).hotTag || '热搜'].filter(Boolean),
            };
          });
        if (topics.length) { cacheSet('baidu', topics); return topics; }
      } catch { /* fallback */ }
    }

    // HTML 回退
    const titleRe = /<div[^>]*class="[^"]*c-single-text-ellipsis[^"]*"[^>]*>(.*?)<\/div>/g;
    const titles: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = titleRe.exec(html)) !== null && titles.length < 30) {
      const t = stripHtml(m[1]);
      if (t && t.length > 1 && !titles.includes(t)) titles.push(t);
    }
    if (!titles.length) throw new Error('百度解析失败');
    const now = new Date().toISOString();
    const topics: HotTopic[] = titles.map((t, i) => ({
      id: genId('bd'), title: t, summary: t, source: '百度热搜', platform: 'baidu',
      heat: Math.max(1000, 100000 - i * 1500), category: guessCategory(t),
      url: `https://www.baidu.com/s?wd=${encodeURIComponent(t)}`,
      createdAt: now, tags: ['热搜'],
    }));
    cacheSet('baidu', topics);
    return topics;
  } catch (e) { console.error('[Baidu]', e); return []; }
}

// ─── 知乎热榜 ────────────────────────────────────────────────────────────────

async function scrapeZhihu(): Promise<HotTopic[]> {
  const hit = cached('zhihu');
  if (hit) return hit;

  try {
    const r = await fetchTO('https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total?limit=30', {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const list: unknown[] = j?.data || [];
    if (!Array.isArray(list) || !list.length) throw new Error('空数据');
    const now = new Date().toISOString();
    const topics: HotTopic[] = (list as Record<string, unknown>[]).slice(0, 30).map((x: Record<string, unknown>, i: number) => {
      const tg = (x.target || {}) as Record<string, unknown>;
      const t = String(tg.title || tg.excerpt || '');
      const raw = String(x.detail_text || '').replace(/[^0-9]/g, '');
      return {
        id: genId('zh'), title: t, summary: String(tg.excerpt || t),
        source: '知乎热榜', platform: 'zhihu',
        heat: Number(raw) || Math.max(100, 3000 - i * 80),
        category: guessCategory(t),
        url: tg.url ? String(tg.url).replace('api.zhihu.com', 'www.zhihu.com')
          : `https://www.zhihu.com/question/${tg.id}`,
        createdAt: now, tags: ['热榜'],
      };
    });
    cacheSet('zhihu', topics);
    return topics;
  } catch (e) { console.error('[Zhihu]', e); return []; }
}

// ─── 公共接口 ────────────────────────────────────────────────────────────────

export interface ScrapeResult {
  source: string;
  platform: string;
  topics: HotTopic[];
  error?: string;
}

/**
 * 并行爬取所有平台热点，返回汇总结果
 */
export async function scrapeAll(): Promise<ScrapeResult[]> {
  const results = await Promise.allSettled([
    scrapeWeibo().then(topics => ({ source: '微博热搜', platform: 'weibo', topics })),
    scrapeBaidu().then(topics => ({ source: '百度热搜', platform: 'baidu', topics })),
    scrapeZhihu().then(topics => ({ source: '知乎热榜', platform: 'zhihu', topics })),
  ]);

  return results.map(r => {
    if (r.status === 'fulfilled') return r.value;
    return { source: '未知', platform: 'unknown', topics: [], error: String(r.reason) };
  });
}

/**
 * 使指定源的缓存失效
 */
export function invalidateCache(source?: string): void {
  if (source) { cache.delete(source); return; }
  cache.clear();
}
