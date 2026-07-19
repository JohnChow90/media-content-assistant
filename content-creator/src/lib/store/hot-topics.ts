import type { HotTopic } from '@/lib/types';
import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

const STORAGE_KEY = 'cc_hot_topics';

/** 获取所有热点话题 */
export function getHotTopics(): HotTopic[] {
  return getFromStorage<HotTopic[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个热点话题 */
export function getHotTopicById(id: string): HotTopic | undefined {
  const topics = getHotTopics();
  return topics.find((t) => t.id === id);
}

/** 添加热点话题 */
export function addHotTopic(topic: Omit<HotTopic, 'id' | 'createdAt'>): HotTopic {
  const topics = getHotTopics();
  const newTopic: HotTopic = {
    ...topic,
    id: `hot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  topics.unshift(newTopic);
  setToStorage(STORAGE_KEY, topics);
  emitStoreChange('hot-topics');
  return newTopic;
}

/** 删除热点话题 */
export function removeHotTopic(id: string): HotTopic[] {
  const topics = getHotTopics();
  const filtered = topics.filter((t) => t.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('hot-topics');
  return filtered;
}

/** 清空所有热点话题 */
export function clearHotTopics(): HotTopic[] {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('hot-topics');
  return [];
}

/**
 * 通过爬虫获取实时热点数据
 *
 * 调用服务端爬虫 API，从微博、百度、知乎等平台爬取真实热点。
 * 失败时回退到 mock 数据。
 */
export async function refreshHotTopics(): Promise<HotTopic[]> {
  try {
    const response = await fetch('/api/hot-topics/refresh', { method: 'POST' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (!data.success || !data.results) throw new Error('API 返回无效数据');

    const allTopics: HotTopic[] = [];
    for (const result of data.results) {
      if (result.topics && Array.isArray(result.topics)) {
        allTopics.push(...result.topics);
      }
    }

    if (allTopics.length === 0) throw new Error('爬虫未获取到任何热点');
    
    // 去重（按标题）
    const seen = new Set<string>();
    const unique = allTopics.filter(t => {
      const key = t.title.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // 按热度降序排列
    unique.sort((a, b) => b.heat - a.heat);

    setToStorage(STORAGE_KEY, unique);
    emitStoreChange('hot-topics');
    return unique;
  } catch (error) {
    console.error('[hot-topics] 爬虫获取失败，回退到 mock:', error);
    const mockData = getMockHotTopics();
    setToStorage(STORAGE_KEY, mockData);
    emitStoreChange('hot-topics');
    return mockData;
  }
}

/**
 * @deprecated 已替换为 refreshHotTopics()，保留以兼容旧调用
 */
export async function refreshHotTopicsFromAI(
  _models?: { id: string; provider: string; apiKey?: string; endpoint?: string }[]
): Promise<HotTopic[]> {
  return refreshHotTopics();
}

/**
 * 获取模拟热点数据（无 AI 配置或 AI 调用失败时兜底）
 */
function getMockHotTopics(): HotTopic[] {
  const now = new Date().toISOString();
  const topics = [
    { title: '2026年人工智能发展新趋势：多模态大模型全面爆发', source: '36氪', platform: 'weibo', heat: 98500, category: '科技', tags: ['AI', '多模态'], url: 'https://weibo.com' },
    { title: '微信视频号电商GMV突破万亿，内容创作者迎来新机遇', source: '微信官方', platform: 'weibo', heat: 87200, category: '科技', tags: ['视频号', '电商'], url: 'https://weibo.com' },
    { title: '《黑神话：悟空》DLC正式公布，2026年底上线', source: '游民星空', platform: 'baidu', heat: 95600, category: '娱乐', tags: ['游戏', '黑神话悟空'], url: 'https://baidu.com' },
    { title: '国产大模型DeepSeek-V4发布，多项基准测试超越GPT-4o', source: '机器之心', platform: 'toutiao', heat: 92300, category: '科技', tags: ['AI', 'DeepSeek'], url: 'https://toutiao.com' },
    { title: '2026年高考报名人数突破1400万，再创历史新高', source: '教育部', platform: 'baidu', heat: 99800, category: '教育', tags: ['高考', '教育'], url: 'https://baidu.com' },
    { title: '小红书商业化提速，品牌合作笔记占比增长300%', source: '亿邦动力', platform: 'weibo', heat: 65400, category: '科技', tags: ['小红书', '商业化'], url: 'https://weibo.com' },
    { title: '五一假期国内旅游人次破4亿，文旅消费强劲复苏', source: '文旅部', platform: 'zhihu', heat: 88700, category: '社会', tags: ['旅游', '消费'], url: 'https://zhihu.com' },
    { title: '苹果Vision Pro 2发布，重量减轻40%售价降低', source: 'IT之家', platform: 'toutiao', heat: 83400, category: '科技', tags: ['苹果', 'VR'], url: 'https://toutiao.com' },
    { title: '新能源汽车渗透率突破65%，燃油车加速退场', source: '汽车之家', platform: 'baidu', heat: 91200, category: '科技', tags: ['新能源', '汽车'], url: 'https://baidu.com' },
    { title: 'B站推出创作者激励计划3.0，中视频创作者收益翻倍', source: '哔哩哔哩', platform: 'bilibili', heat: 74500, category: '科技', tags: ['B站', '创作者'], url: 'https://bilibili.com' },
    { title: '2026年NBA总决赛收视率创十年新高，中国观众增长显著', source: '腾讯体育', platform: 'weibo', heat: 67800, category: '体育', tags: ['NBA', '篮球'], url: 'https://weibo.com' },
    { title: 'A股市场全面推行注册制两周年，IPO审核效率提升', source: '证券时报', platform: 'toutiao', heat: 78900, category: '财经', tags: ['A股', '注册制'], url: 'https://toutiao.com' },
    { title: '中国空间站科学实验成果丰硕，30余项实验数据公布', source: '新华社', platform: 'baidu', heat: 85600, category: '科技', tags: ['航天', '空间站'], url: 'https://baidu.com' },
    { title: '知识付费赛道回暖，得到App年度订阅用户增长翻倍', source: '36氪', platform: 'zhihu', heat: 56700, category: '教育', tags: ['知识付费', '教育'], url: 'https://zhihu.com' },
    { title: '国产动漫《时光代理人》第三季定档，海外评分创新高', source: 'AcFun', platform: 'bilibili', heat: 72300, category: '娱乐', tags: ['国漫', '动漫'], url: 'https://bilibili.com' },
  ];
  return topics.map((t) => ({
    id: `hot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...t,
    summary: t.title,
    category: t.category || '综合',
    createdAt: now,
  }));
}
