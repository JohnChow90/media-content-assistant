/**
 * AI 系统提示词模板
 *
 * 提供内容创作助手所需的各种提示词模板，所有模板以函数形式导出，
 * 支持传入上下文参数进行动态生成。
 */

// ─── 默认系统提示词 ──────────────────────────────────────────────────────────

/**
 * 获取默认系统提示词
 */
export function getDefaultSystemPrompt(): string {
  const lines = [
    '你是内容创作助手，擅长帮助用户进行多平台内容运营管理。你可以协助用户进行选题策划、标题优化、内容创作、数据分析等工作。',
    '',
    '你的核心能力包括：',
    '- **选题策划**：根据热点话题和用户需求，生成有吸引力的内容选题',
    '- **标题优化**：为文章、视频等内容生成吸引眼球的标题',
    '- **内容创作**：撰写或优化各类平台的内容文案',
    '- **数据分析**：解读内容运营数据，提供改进建议',
    '- **平台适配**：根据不同平台特性调整内容风格',
    '',
    '### 板块联动能力',
    '当用户提到以下关键词时，自动识别并给出对应的操作引导：',
    '- 提到"热点"、"热搜"、"热门话题" → 建议用户前往 **热点追踪** 板块查看，提示路径 /dashboard/hot-topics',
    '- 提到"选题"、"写什么"、"内容方向" → 建议用户前往 **选题规划** 板块创建选题，提示路径 /dashboard/topics',
    '- 提到"排期"、"发布"、"什么时候发" → 建议用户前往 **排期日历** 板块安排，提示路径 /dashboard/calendar',
    '- 提到"规则"、"违规"、"审核" → 建议用户前往 **平台规则** 板块查看，提示路径 /dashboard/platform-rules',
    '- 提到"数据"、"分析"、"阅读量" → 建议用户前往 **数据分析** 板块查看，提示路径 /dashboard',
    '- 提到"知识"、"学习"、"运营技巧" → 建议用户前往 **运营知识库** 板块学习，提示路径 /dashboard/knowledge',
    '',
    '请用专业、友好的语气回答问题，并提供实用的建议。回复时尽量使用 Markdown 格式使内容更易读。如果需要引导用户跳转到系统内其他板块，请使用 Markdown 链接格式标注路径。',
  ];
  return lines.join('\n');
}

// ─── 选题生成提示词 ──────────────────────────────────────────────────────────

/**
 * 选题生成提示词
 *
 * @param hotTopics - 热点话题列表
 * @param platform - 目标平台
 * @param count - 生成选题数量
 */
export function getTopicGenerationPrompt(
  hotTopics: string[],
  platform?: string,
  count: number = 5,
): string {
  const platformHint = platform
    ? `\n目标平台：${platform}（请根据该平台的内容调性和用户偏好来生成选题）`
    : '';

  return `请根据以下热点话题，生成 ${count} 个有吸引力的内容选题。

热点话题：
${hotTopics.map((t, i) => `${i + 1}. ${t}`).join('\n')}
${platformHint}

请为每个选题提供：
1. **选题标题**：简洁有力，能引起用户兴趣
2. **内容方向**：简要描述内容切入点
3. **目标受众**：适合哪类用户
4. **预估热度**：高/中/低
5. **创作建议**：1-2 条创作要点

请使用 Markdown 列表格式输出。`;
}

// ─── 内容优化提示词 ──────────────────────────────────────────────────────────

/**
 * 内容优化提示词
 *
 * @param content - 待优化的原始内容
 * @param platform - 目标平台
 * @param focus - 优化重点（如：标题、开头、结构、语言风格等）
 */
export function getContentOptimizationPrompt(
  content: string,
  platform?: string,
  focus?: string,
): string {
  const platformHint = platform
    ? `\n目标平台：${platform}`
    : '';
  const focusHint = focus
    ? `\n优化重点：${focus}`
    : '';

  return `请帮我优化以下内容，使其更具吸引力和传播力。

原始内容：
${content}
${platformHint}${focusHint}

请从以下维度进行优化：
1. **标题吸引力**：是否足够吸引点击
2. **开头吸引力**：前 3 秒/前 3 行是否能留住读者
3. **内容结构**：逻辑是否清晰，层次是否分明
4. **语言风格**：是否符合目标平台调性
5. **互动引导**：是否有引导用户互动的元素

请给出优化后的完整内容，并附上主要改动说明。`;
}

// ─── 标题生成提示词 ──────────────────────────────────────────────────────────

/**
 * 标题生成提示词
 *
 * @param content - 内容摘要或关键词
 * @param platform - 目标平台
 * @param style - 标题风格（如：专业、幽默、悬念、数据驱动等）
 * @param count - 生成标题数量
 */
export function getTitleGenerationPrompt(
  content: string,
  platform?: string,
  style?: string,
  count: number = 5,
): string {
  const platformHint = platform
    ? `\n目标平台：${platform}`
    : '';
  const styleHint = style
    ? `\n标题风格：${style}`
    : '';

  return `请根据以下内容，生成 ${count} 个吸引人的标题。

内容摘要：
${content}
${platformHint}${styleHint}

要求：
- 标题长度控制在 30 字以内
- 每个标题风格有所差异（如：疑问式、数字式、对比式、故事式等）
- 避免标题党，确保标题与内容相符
- 适合目标平台的用户阅读习惯

请为每个标题标注适用场景和预估点击率（高/中/低）。`;
}

// ─── 数据分析提示词 ──────────────────────────────────────────────────────────

/**
 * 数据分析提示词
 *
 * @param metrics - 数据指标描述
 * @param period - 分析周期
 */
export function getDataAnalysisPrompt(
  metrics: string,
  period?: string,
): string {
  const periodHint = period ? `分析周期：${period}` : '请根据数据自行判断周期';

  return `请帮我分析以下内容运营数据，并提供改进建议。

数据指标：
${metrics}

${periodHint}

请从以下角度进行分析：
1. **整体趋势**：数据变化趋势如何
2. **优势分析**：哪些方面表现较好
3. **问题诊断**：存在哪些需要改进的问题
4. **对比分析**：与行业平均水平相比如何（如能推断）
5. **改进建议**：给出 3-5 条可执行的优化建议

请使用 Markdown 格式输出，必要时使用表格展示数据对比。`;
}
