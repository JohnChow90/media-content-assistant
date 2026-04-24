import type {
  HotTopic,
  Topic,
  Schedule,
  AnalyticsData,
  KnowledgeArticle,
  PlatformRule,
  ViolationWord,
} from '@/lib/types';
import { TopicStatus, Priority } from '@/lib/constants/status';

import { addHotTopic } from './hot-topics';
import { createTopic } from './topics';
import { createSchedule } from './schedules';
import { addAnalyticsData } from './analytics';
import { addArticle } from './knowledge';
import { addRule, addViolationWord } from './platform-rules';

// ─── localStorage helpers ────────────────────────────────────────────────────

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Seed guard ──────────────────────────────────────────────────────────────

const SEEDED_KEY = 'cc_seeded';

/** 检查是否已经初始化过种子数据 */
export function isSeeded(): boolean {
  return getFromStorage<boolean>(SEEDED_KEY, false);
}

// ─── Date helpers ────────────────────────────────────────────────────────────

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

/** 获取本周一到周日 */
function getCurrentWeekDates(): string[] {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7));
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

// ─── Seed data factories ─────────────────────────────────────────────────────

const PLATFORMS = ['wechat', 'toutiao', 'baijiahao', 'pengpai'] as const;

function createHotTopics(): Omit<HotTopic, 'id' | 'createdAt'>[] {
  return [
    {
      title: 'GPT-5 发布在即：多模态能力再升级，内容创作将迎新变革',
      summary: 'OpenAI 即将发布 GPT-5，多模态理解与生成能力大幅提升，对内容创作者将产生深远影响。',
      source: '36氪',
      heat: 98500,
      category: '科技',
      platform: 'toutiao',
      url: 'https://example.com/gpt5',
      tags: ['AI', 'GPT-5', '人工智能', '内容创作'],
    },
    {
      title: '2025 年短视频行业报告：用户日均使用时长突破 180 分钟',
      summary: '最新行业报告显示，短视频用户使用时长持续增长，内容创作者需关注平台算法变化。',
      source: 'QuestMobile',
      heat: 87200,
      category: '财经',
      platform: 'toutiao',
      url: 'https://example.com/short-video',
      tags: ['短视频', '行业报告', '用户增长'],
    },
    {
      title: '微信视频号全面开放带货功能，创作者变现新渠道',
      summary: '微信视频号正式向所有创作者开放带货功能，提供完整的电商解决方案。',
      source: '微信官方',
      heat: 92100,
      category: '科技',
      platform: 'wechat',
      url: 'https://example.com/wechat-shop',
      tags: ['微信', '视频号', '带货', '变现'],
    },
    {
      title: '教育部发布新规：规范教育类自媒体内容发布',
      summary: '教育部联合网信办发布新规，对教育类自媒体的内容质量与合规性提出更高要求。',
      source: '教育部官网',
      heat: 65400,
      category: '教育',
      platform: 'baijiahao',
      url: 'https://example.com/edu-rule',
      tags: ['教育', '自媒体', '监管', '合规'],
    },
    {
      title: '中医养生内容爆火：年轻人成为健康科普新受众',
      summary: '健康养生类内容在各大平台持续走热，年轻用户群体对中医养生话题兴趣浓厚。',
      source: '丁香医生',
      heat: 78900,
      category: '健康',
      platform: 'pengpai',
      url: 'https://example.com/health-tcm',
      tags: ['健康', '中医', '养生', '年轻人'],
    },
    {
      title: '国产大模型价格战白热化：通义千问再降价 50%',
      summary: '阿里云宣布通义千问 API 价格下调 50%，AI 应用开发成本进一步降低。',
      source: '阿里云官方',
      heat: 85600,
      category: '科技',
      platform: 'toutiao',
      url: 'https://example.com/qwen-price',
      tags: ['AI', '大模型', '通义千问', '价格'],
    },
    {
      title: '《黑神话：悟空》获 TGA 年度最佳，国产游戏出海里程碑',
      summary: '国产 3A 大作《黑神话：悟空》荣获 TGA 年度最佳游戏，中国文化输出再创佳绩。',
      source: '游戏葡萄',
      heat: 95800,
      category: '文化',
      platform: 'pengpai',
      url: 'https://example.com/wukong-tga',
      tags: ['游戏', '黑神话悟空', '文化输出', 'TGA'],
    },
    {
      title: '百家号创作者激励计划升级：优质内容最高补贴 10 万元',
      summary: '百家号推出全新创作者激励计划，对优质原创内容提供最高 10 万元补贴。',
      source: '百家号官方',
      heat: 72300,
      category: '财经',
      platform: 'baijiahao',
      url: 'https://example.com/bjh-incentive',
      tags: ['百家号', '创作者', '激励计划', '补贴'],
    },
    {
      title: '小红书种草经济报告：KOC 成为品牌营销新主力',
      summary: '最新报告显示，KOC（关键意见消费者）在小红书平台上的种草转化率远超传统 KOL。',
      source: 'CBNData',
      heat: 81400,
      category: '财经',
      platform: 'wechat',
      url: 'https://example.com/koc-report',
      tags: ['种草', 'KOC', '品牌营销', '小红书'],
    },
    {
      title: 'AI 写作工具横评：哪款最适合中文内容创作？',
      summary: '对市面上主流 AI 写作工具进行全面评测，从中文理解、创作质量、使用成本等维度对比。',
      source: '新榜',
      heat: 69800,
      category: '科技',
      platform: 'toutiao',
      url: 'https://example.com/ai-writing',
      tags: ['AI', '写作工具', '内容创作', '评测'],
    },
    {
      title: '传统文化复兴：非遗内容在短视频平台获亿级播放',
      summary: '非遗传承人通过短视频平台展示传统技艺，多个非遗话题播放量破亿。',
      source: '人民日报',
      heat: 88700,
      category: '文化',
      platform: 'pengpai',
      url: 'https://example.com/intangible-heritage',
      tags: ['非遗', '传统文化', '短视频', '文化复兴'],
    },
    {
      title: '2025 考研报名人数再创新高：教育内容需求持续增长',
      summary: '2025 年全国硕士研究生报名人数突破 520 万，考研相关内容创作迎来新机遇。',
      source: '中国教育在线',
      heat: 74600,
      category: '教育',
      platform: 'baijiahao',
      url: 'https://example.com/kaoyan-2025',
      tags: ['考研', '教育', '内容需求', '在线教育'],
    },
    {
      title: '直播电商新规出台：规范带货话术与虚假宣传',
      summary: '市场监管总局发布直播电商新规，对带货话术、虚假宣传等行为进行严格规范。',
      source: '市场监管总局',
      heat: 76200,
      category: '财经',
      platform: 'wechat',
      url: 'https://example.com/livestream-rule',
      tags: ['直播电商', '监管', '合规', '带货'],
    },
    {
      title: '心理健康内容关注度飙升：焦虑与压力管理成热门话题',
      summary: '各大平台心理健康相关内容搜索量同比增长 200%，焦虑与压力管理话题最受关注。',
      source: '简单心理',
      heat: 83500,
      category: '健康',
      platform: 'toutiao',
      url: 'https://example.com/mental-health',
      tags: ['心理健康', '焦虑', '压力管理', '自我成长'],
    },
    {
      title: '娱乐产业年度盘点：短剧市场爆发式增长',
      summary: '2025 年短剧市场规模突破 500 亿，精品短剧成为内容创业新风口。',
      source: '骨朵网络影视',
      heat: 90200,
      category: '娱乐',
      platform: 'pengpai',
      url: 'https://example.com/short-drama',
      tags: ['短剧', '娱乐', '内容创业', '市场增长'],
    },
  ];
}

function createTopics(): Omit<Topic, 'id' | 'createdAt' | 'updatedAt'>[] {
  return [
    {
      title: 'AI 时代内容创作者的生存指南',
      description: '探讨在 AI 工具普及的背景下，内容创作者如何保持核心竞争力，建立个人品牌壁垒。',
      status: TopicStatus.InProgress,
      priority: Priority.High,
      platform: 'wechat',
      tags: ['AI', '内容创作', '职业发展'],
      hotTopicId: 'hot_1',
      content: '',
      scheduledDate: daysAgo(-2),
    },
    {
      title: '微信公众号标题优化的 10 个实用技巧',
      description: '总结微信公众号标题写作的实战经验，帮助创作者提升文章打开率。',
      status: TopicStatus.Draft,
      priority: Priority.Medium,
      platform: 'wechat',
      tags: ['标题优化', '微信公众号', '写作技巧'],
      content: '',
    },
    {
      title: '今日头条算法解析：如何写出高推荐量的文章',
      description: '深入分析今日头条推荐算法机制，提供提升文章推荐量的具体策略。',
      status: TopicStatus.Idea,
      priority: Priority.Medium,
      platform: 'toutiao',
      tags: ['算法', '今日头条', '推荐机制'],
      content: '',
    },
    {
      title: '百家号 SEO 优化实战：从零到月入过万',
      description: '分享百家号 SEO 优化实操经验，包括关键词布局、标题技巧、内容策略等。',
      status: TopicStatus.Published,
      priority: Priority.High,
      platform: 'baijiahao',
      tags: ['SEO', '百家号', '变现'],
      content: '在百家号运营中，SEO 是获取流量的核心手段...',
      scheduledDate: daysAgo(3),
    },
    {
      title: '多平台内容分发策略：一鱼多吃的高效玩法',
      description: '介绍如何将一篇内容适配多个平台发布，实现内容价值最大化。',
      status: TopicStatus.Review,
      priority: Priority.Urgent,
      platform: 'pengpai',
      tags: ['多平台', '内容分发', '效率'],
      content: '多平台运营是当下内容创作者的必备技能...',
    },
    {
      title: '短视频脚本写作入门：从零开始学写爆款脚本',
      description: '系统讲解短视频脚本的结构、节奏和写作技巧，适合新手入门学习。',
      status: TopicStatus.Draft,
      priority: Priority.Low,
      platform: 'toutiao',
      tags: ['短视频', '脚本', '写作入门'],
      content: '',
    },
    {
      title: '健康科普类内容的合规创作指南',
      description: '梳理健康科普内容创作的法律法规要求，帮助创作者规避合规风险。',
      status: TopicStatus.Idea,
      priority: Priority.Medium,
      platform: 'baijiahao',
      tags: ['健康', '合规', '科普'],
      content: '',
    },
    {
      title: '2025 年内容创业趋势预测与机会分析',
      description: '基于行业数据与趋势分析，预测 2025 年内容创业的热门赛道与机会点。',
      status: TopicStatus.InProgress,
      priority: Priority.High,
      platform: 'wechat',
      tags: ['趋势', '内容创业', '机会分析'],
      content: '',
      scheduledDate: daysAgo(-5),
    },
    {
      title: '如何用 AI 工具提升内容创作效率',
      description: '介绍多款 AI 写作辅助工具的使用方法，帮助创作者提升内容产出效率。',
      status: TopicStatus.Published,
      priority: Priority.Medium,
      platform: 'toutiao',
      tags: ['AI工具', '效率', '内容创作'],
      content: 'AI 工具已经成为内容创作者的得力助手...',
      scheduledDate: daysAgo(7),
    },
    {
      title: '粉丝运营核心方法论：从 0 到 10 万粉丝的增长路径',
      description: '系统总结粉丝运营的方法论，包括内容规划、互动策略、社群运营等关键环节。',
      status: TopicStatus.Idea,
      priority: Priority.High,
      platform: 'pengpai',
      tags: ['粉丝增长', '运营', '方法论'],
      content: '',
    },
  ];
}

function createSchedules(topicIds: string[]): Omit<Schedule, 'id'>[] {
  const weekDates = getCurrentWeekDates();
  return [
    {
      topicId: topicIds[0],
      title: 'AI 时代内容创作者的生存指南',
      platform: 'wechat',
      date: weekDates[0],
      time: '08:00',
      status: 'published',
      notes: '已发布，数据表现良好',
    },
    {
      topicId: topicIds[1],
      title: '微信公众号标题优化的 10 个实用技巧',
      platform: 'wechat',
      date: weekDates[1],
      time: '10:00',
      status: 'scheduled',
      notes: '待审核',
    },
    {
      topicId: topicIds[2],
      title: '今日头条算法解析',
      platform: 'toutiao',
      date: weekDates[2],
      time: '12:00',
      status: 'draft',
      notes: '初稿完成，需要配图',
    },
    {
      topicId: topicIds[4],
      title: '多平台内容分发策略',
      platform: 'pengpai',
      date: weekDates[3],
      time: '09:30',
      status: 'scheduled',
      notes: '需要根据各平台特点调整格式',
    },
    {
      topicId: topicIds[7],
      title: '2025 年内容创业趋势预测',
      platform: 'wechat',
      date: weekDates[4],
      time: '08:00',
      status: 'draft',
      notes: '正在撰写中',
    },
    {
      topicId: topicIds[5],
      title: '短视频脚本写作入门',
      platform: 'toutiao',
      date: weekDates[5],
      time: '14:00',
      status: 'scheduled',
      notes: '周末发布，流量较好',
    },
    {
      topicId: topicIds[3],
      title: '百家号 SEO 优化实战',
      platform: 'baijiahao',
      date: weekDates[5],
      time: '16:00',
      status: 'published',
      notes: '已发布，阅读量超预期',
    },
    {
      topicId: topicIds[9],
      title: '粉丝运营核心方法论',
      platform: 'pengpai',
      date: weekDates[6],
      time: '10:00',
      status: 'scheduled',
      notes: '系列文章第一篇',
    },
  ];
}

function createAnalyticsData(): Omit<AnalyticsData, 'date'>[] {
  const records: Omit<AnalyticsData, 'date'>[] = [];
  const platformBases: Record<string, { views: number; likes: number; comments: number; shares: number; followers: number }> = {
    wechat: { views: 5000, likes: 300, comments: 80, shares: 150, followers: 50 },
    toutiao: { views: 15000, likes: 800, comments: 200, shares: 400, followers: 100 },
    baijiahao: { views: 10000, likes: 500, comments: 120, shares: 250, followers: 80 },
    pengpai: { views: 8000, likes: 400, comments: 100, shares: 200, followers: 60 },
  };

  for (let day = 29; day >= 0; day--) {
    const dateStr = daysAgo(day);
    for (const platform of PLATFORMS) {
      const base = platformBases[platform];
      // 添加随机波动，模拟真实数据
      const factor = 0.6 + Math.random() * 0.8;
      // 周末流量略高
      const dayOfWeek = new Date(dateStr).getDay();
      const weekendBoost = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.3 : 1.0;

      records.push({
        platform,
        views: Math.round(base.views * factor * weekendBoost),
        likes: Math.round(base.likes * factor * weekendBoost),
        comments: Math.round(base.comments * factor * weekendBoost),
        shares: Math.round(base.shares * factor * weekendBoost),
        followers: Math.round(base.followers * factor * (0.8 + Math.random() * 0.4)),
      });
    }
  }

  return records;
}

function createKnowledgeArticles(): Omit<KnowledgeArticle, 'id' | 'createdAt' | 'updatedAt'>[] {
  return [
    {
      title: '选题策划的 5 个核心方法论',
      content: `## 选题策划的 5 个核心方法论

选题是内容创作的第一步，也是最关键的一步。好的选题决定了内容的传播潜力和受众覆盖面。

### 1. 热点追踪法
关注行业热点和社会话题，结合自身定位进行二次创作。推荐工具：微博热搜、百度指数、微信指数。

### 2. 用户需求分析法
通过评论区、私信、问卷调查等方式收集用户关心的问题，从中提炼选题方向。

### 3. 竞品分析法
定期分析同领域头部账号的内容策略，找到差异化切入点。

### 4. 数据驱动法
利用平台数据分析工具，找出历史表现最好的内容类型和话题方向。

### 5. 系列化选题法
将大主题拆解为系列小话题，形成内容矩阵，提升用户粘性。

> 实践建议：每周固定时间进行选题规划，建立选题库，保持 2-3 周的内容储备。`,
      category: '选题技巧',
      tags: ['选题', '策划', '方法论', '内容创作'],
    },
    {
      title: '高打开率标题的写作公式与案例分析',
      content: `## 高打开率标题的写作公式与案例分析

标题是用户决定是否点击的第一要素。以下是经过验证的几种高打开率标题公式。

### 公式一：数字 + 痛点 + 解决方案
示例："5 个方法让你的公众号阅读量翻倍"
- 数字增加具体感
- 痛点引发共鸣
- 解决方案提供价值预期

### 公式二：反常识 + 解释
示例："为什么日更反而降低了我的粉丝增长？"
- 打破常规认知
- 激发好奇心

### 公式三：目标受众 + 利益点
示例："自媒体新手必看：第一个月如何获得 1000 粉丝"
- 精准定位受众
- 明确利益承诺

### 注意事项
- 避免标题党，标题与内容要匹配
- 控制标题长度，微信建议 28 字以内
- 适当使用关键词，有利于搜索推荐`,
      category: '标题优化',
      tags: ['标题', '写作技巧', '打开率', '公式'],
    },
    {
      title: '微信公众号排版规范与美化技巧',
      content: `## 微信公众号排版规范与美化技巧

良好的排版能显著提升阅读体验和完读率。

### 基础排版规范
- **字体大小**：正文 15-16px，注释 13-14px
- **行间距**：1.6-1.8 倍
- **段间距**：段前段后各留 1 行空白
- **页边距**：左右各留 15-20px

### 视觉美化技巧
1. 使用统一的配色方案，建议不超过 3 种颜色
2. 小标题使用加粗或底色突出
3. 适当使用分割线区分章节
4. 图片宽度与正文一致，高度适中
5. 重点内容使用引用格式或加粗标注

### 排版工具推荐
- 秀米编辑器
- 135 编辑器
- 壹伴插件

> 核心原则：排版服务于阅读体验，避免过度装饰。`,
      category: '内容排版',
      tags: ['排版', '微信公众号', '美化', '规范'],
    },
    {
      title: '内容数据分析入门：看懂核心指标',
      content: `## 内容数据分析入门：看懂核心指标

数据分析是内容运营优化的基础，掌握核心指标的含义和分析方法至关重要。

### 核心指标解读

| 指标 | 含义 | 优秀标准 |
|------|------|----------|
| 阅读量 | 文章被打开的次数 | 因平台而异 |
| 打开率 | 阅读量/推送量 | > 5% |
| 完读率 | 读完全文的比例 | > 30% |
| 分享率 | 分享次数/阅读量 | > 3% |
| 粉丝转化率 | 新增粉丝/阅读量 | > 1% |

### 分析方法
1. **趋势分析**：对比不同时间段的数据变化
2. **对比分析**：对比不同内容类型的表现差异
3. **漏斗分析**：从曝光到转化的各环节流失情况
4. **归因分析**：找出表现好/差的具体原因

> 建议：每周进行一次数据复盘，每月进行一次深度分析。`,
      category: '数据分析',
      tags: ['数据分析', '指标', '运营', '复盘'],
    },
    {
      title: '多平台运营策略：如何高效管理 4 个以上平台',
      content: `## 多平台运营策略：如何高效管理 4 个以上平台

多平台运营是扩大影响力的有效手段，但也带来了管理复杂度的挑战。

### 平台差异化策略

**微信公众号**：深度内容，品牌建设，粉丝沉淀
**今日头条**：资讯内容，算法推荐，流量获取
**百家号**：SEO 导流，搜索排名，长尾流量
**企鹅号**：内容分发，广覆盖，品牌曝光

### 内容适配原则
1. 一稿多改，而非一稿多发
2. 根据平台调性调整标题风格
3. 适配不同平台的图片尺寸要求
4. 调整内容长度和结构

### 效率提升工具
- 内容排期表（Excel / Notion）
- 多平台发布工具（壹伴、新媒体管家）
- 数据汇总工具（新榜、蝉妈妈）

### 时间管理建议
- 固定创作时间：每天上午集中创作
- 固定发布时间：根据各平台流量高峰安排
- 固定复盘时间：每周五下午数据复盘`,
      category: '平台运营',
      tags: ['多平台', '运营策略', '效率', '管理'],
    },
    {
      title: '粉丝增长实战：从 0 到 10 万的完整路径',
      content: `## 粉丝增长实战：从 0 到 10 万的完整路径

粉丝增长是内容创作者最关心的指标之一。以下是基于实战经验总结的增长路径。

### 阶段一：0-1000 粉丝（冷启动期）
- **策略**：高质量内容 + 主动推广
- **重点**：建立内容风格，找到目标受众
- **方法**：在相关社群分享、参与话题讨论、互推合作

### 阶段二：1000-10000 粉丝（增长期）
- **策略**：爆款内容 + 系列化运营
- **重点**：提升内容传播力，建立粉丝粘性
- **方法**：追热点、做系列、搞活动

### 阶段三：10000-100000 粉丝（爆发期）
- **策略**：品牌化 + 多渠道引流
- **重点**：扩大影响力，实现商业变现
- **方法**：跨平台运营、KOL 合作、付费推广

### 关键数据指标
- 日均净增粉丝 > 总粉丝数的 1%
- 粉丝留存率 > 80%
- 互动率 > 5%

> 核心心法：粉丝增长的本质是持续提供价值，内容质量永远是第一位的。`,
      category: '粉丝增长',
      tags: ['粉丝增长', '运营', '实战', '路径'],
    },
  ];
}

function createPlatformRules(): Omit<PlatformRule, 'id' | 'updatedAt'>[] {
  return [
    {
      platform: 'wechat',
      title: '微信公众号内容发布规范',
      content: `1. 禁止发布违反国家法律法规的内容
2. 禁止发布虚假信息、谣言
3. 禁止发布低俗、色情、暴力内容
4. 禁止发布涉及政治敏感话题的内容
5. 文章标题不得使用过度夸张的表述
6. 图片必须拥有版权或使用免费图库
7. 外链需经过微信白名单审核
8. 诱导分享行为将被处罚`,
      category: '内容规范',
    },
    {
      platform: 'wechat',
      title: '微信公众号原创声明与抄袭处理规则',
      content: `1. 原创声明需确保内容确实为原创
2. 引用他人内容需注明出处
3. 抄袭行为将被扣除信用分
4. 连续抄袭将面临封号处理
5. 被抄袭可发起原创维权投诉
6. 洗稿行为同样视为违规`,
      category: '原创保护',
    },
    {
      platform: 'toutiao',
      title: '今日头条内容质量评分标准',
      content: `1. 标题质量：标题与内容相关度、吸引力
2. 内容质量：信息密度、逻辑性、可读性
3. 原创度：内容原创程度
4. 互动质量：评论区的讨论质量
5. 垂直度：内容与账号定位的匹配度
6. 时效性：内容的时效性价值

评分越高，推荐量越大。低质量内容将减少推荐。`,
      category: '质量标准',
    },
    {
      platform: 'toutiao',
      title: '今日头条违规内容处罚规则',
      content: `1. 标题党：标题与内容严重不符，扣 50 分
2. 旧闻新发：发布过时信息冒充新闻，扣 30 分
3. 内容低质：拼凑、抄袭、无价值内容，扣 20 分
4. 违规推广：软文过度、违规广告，扣 40 分
5. 信用分低于 0 将封禁账号
6. 严重违规直接永久封禁`,
      category: '违规处罚',
    },
    {
      platform: 'baijiahao',
      title: '百家号 SEO 优化指南',
      content: `1. 标题包含核心关键词，建议前置
2. 文章开头 200 字出现 2-3 次关键词
3. 图片 alt 属性添加关键词描述
4. 文章字数建议 800-2000 字
5. 使用小标题（H2/H3）组织内容结构
6. 适当添加内链，提升页面权重
7. 发布时间保持规律性
8. 内容更新频率建议每周 3-5 篇`,
      category: 'SEO优化',
    },
    {
      platform: 'baijiahao',
      title: '百家号内容审核标准',
      content: `1. 政治敏感内容：零容忍，直接拒审
2. 虚假信息：核实后拒审
3. 广告推广：需通过百家号广告系统
4. 图片要求：清晰、无水印、尺寸合规
5. 视频要求：画质清晰、无违规内容
6. 标题要求：禁止特殊符号堆砌
7. 版权要求：需提供版权证明或授权`,
      category: '审核标准',
    },
    {
      platform: 'pengpai',
      title: '企鹅号内容推荐机制说明',
      content: `1. 冷启动阶段：新内容推送给少量用户测试
2. 互动评估：根据点击率、阅读完成率、互动率评估
3. 扩大推荐：表现好的内容进入更大推荐池
4. 持续推荐：持续表现好的内容获得长期推荐
5. 降温机制：互动下降的内容减少推荐

影响推荐的核心因素：内容质量、账号权重、发布时间、用户画像匹配度。`,
      category: '推荐机制',
    },
    {
      platform: 'pengpai',
      title: '企鹅号创作者等级与权益说明',
      content: `1. 等级划分：Lv1-Lv5，根据内容质量和账号活跃度评定
2. Lv1：基础权益，可发布内容
3. Lv2：开通原创保护、评论管理
4. Lv3：开通赞赏功能、数据分析增强版
5. Lv4：优先推荐、专属运营对接
6. Lv5：最高推荐权重、商业合作优先权

等级每月评估一次，连续低质量内容将降级。`,
      category: '等级权益',
    },
  ];
}

function createViolationWords(): Omit<ViolationWord, 'id'>[] {
  return [
    // wechat
    { word: '包治百病', level: 'forbidden', platform: 'wechat', description: '涉及医疗虚假宣传，违反广告法' },
    { word: '国家级', level: 'caution', platform: 'wechat', description: '慎用极限词，可能违反广告法' },
    { word: '第一品牌', level: 'forbidden', platform: 'wechat', description: '极限用语，违反广告法第九条' },
    { word: '秒杀', level: 'warning', platform: 'wechat', description: '营销用语，注意使用场景' },
    { word: '万能', level: 'caution', platform: 'wechat', description: '夸大宣传用语，注意语境' },
    // toutiao
    { word: '震惊', level: 'warning', platform: 'toutiao', description: '标题党常用词，影响内容质量评分' },
    { word: '不转不是中国人', level: 'forbidden', platform: 'toutiao', description: '道德绑架类表述，严重违规' },
    { word: '点击就送', level: 'warning', platform: 'toutiao', description: '诱导点击类表述' },
    { word: '内部消息', level: 'caution', platform: 'toutiao', description: '可能涉及虚假信息传播' },
    { word: '刚刚确认', level: 'warning', platform: 'toutiao', description: '营造虚假紧迫感' },
    // baijiahao
    { word: '最好', level: 'caution', platform: 'baijiahao', description: '极限词，注意使用场景' },
    { word: '独家', level: 'caution', platform: 'baijiahao', description: '需确保内容确实为独家' },
    { word: '权威认证', level: 'warning', platform: 'baijiahao', description: '需提供认证证明' },
    { word: '100%有效', level: 'forbidden', platform: 'baijiahao', description: '绝对化用语，违反广告法' },
    { word: '顶级', level: 'caution', platform: 'baijiahao', description: '极限词，注意语境' },
    // pengpai
    { word: '马上删', level: 'warning', platform: 'pengpai', description: '营造虚假紧迫感，诱导点击' },
    { word: '速看', level: 'warning', platform: 'pengpai', description: '标题党常用词' },
    { word: '绝密', level: 'caution', platform: 'pengpai', description: '涉及信息真实性，慎用' },
    { word: '史上最强', level: 'forbidden', platform: 'pengpai', description: '极限用语，违反广告法' },
    { word: '全网最低', level: 'forbidden', platform: 'pengpai', description: '价格类极限用语，违反广告法' },
  ];
}

// ─── Main seed function ──────────────────────────────────────────────────────

/** 初始化种子数据（仅在首次运行时执行） */
export function seedData(): void {
  if (isSeeded()) return;

  // 1. 热点话题
  const hotTopics = createHotTopics();
  for (const topic of hotTopics) {
    addHotTopic(topic);
  }

  // 2. 选题
  const topics = createTopics();
  const topicIds: string[] = [];
  for (const topic of topics) {
    const created = createTopic(topic);
    topicIds.push(created.id);
  }

  // 3. 排期
  const schedules = createSchedules(topicIds);
  for (const schedule of schedules) {
    createSchedule(schedule);
  }

  // 4. 数据分析（30 天）
  const analyticsRecords = createAnalyticsData();
  for (const record of analyticsRecords) {
    addAnalyticsData(record);
  }

  // 5. 知识文章
  const articles = createKnowledgeArticles();
  for (const article of articles) {
    addArticle(article);
  }

  // 6. 平台规则
  const rules = createPlatformRules();
  for (const rule of rules) {
    addRule(rule);
  }

  // 7. 违规词
  const violationWords = createViolationWords();
  for (const word of violationWords) {
    addViolationWord(word);
  }

  // 标记已初始化
  setToStorage(SEEDED_KEY, true);
}
