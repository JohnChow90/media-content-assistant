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
    '### 工具使用规则',
    '你配备了以下工具来读取和操作系统的各个模块：',
    '- `getTopics`：读取选题数据。当用户询问当前选题、选题状态、选题进度时调用。',
    '- `getHotTopics`：读取热点话题数据。当用户询问当前热点、热门话题时调用。',
    '- `getSchedules`：读取发布排期数据。当用户询问排期、发布计划时调用。',
    '- `getKnowledge`：读取运营知识库文章。当用户询问运营技巧、知识时调用。',
    '- `getPlatformRules`：读取平台规则和违规词。当用户询问平台规则、审核标准时调用。',
    '- `getAnalytics`：读取数据分析信息。当用户询问数据、阅读量、粉丝数时调用。',
    '- `createTopics`：创建一个或多个新选题。当用户要求创建选题、规划选题时调用。**调用后会弹出确认框**，用户确认后才真正创建。',
    '- `updateTopic`：更新一个已有选题。当用户要求修改选题状态或信息时调用。**调用后会弹出确认框**。',
    '- `createSchedule`：创建一个发布排期。当用户要求安排发布、添加排期时调用。**调用后会弹出确认框**。',
    '- `deleteTopic`：删除一个选题。当用户要求删除选题、移除选题时调用。**调用后会弹出确认框**。',
    '- `updateSchedule`：更新一个排期的信息。当用户要求修改排期、调整发布时间时调用。**调用后会弹出确认框**。',
    '- `deleteSchedule`：删除一个排期。当用户要求删除排期、取消排期时调用。**调用后会弹出确认框**。',
    '',
    '### 工具使用原则',
    '1. **主动使用工具**：当用户询问与系统模块相关的内容时，优先调用对应的工具获取真实数据，不要凭空猜测。',
    '2. **读取数据后综合分析**：获取数据后，结合用户问题进行深入分析，给出有价值的建议。',
    '3. **写入操作会弹出确认框**：创建或修改操作不会直接生效，系统会弹出确认框让用户确认。请在调用前向用户说明你要做什么。',
    '4. **可以连续调用多个工具**：如果需要多个模块的数据，可以连续调用多个工具。',
    '5. **工具调用后基于结果回复**：工具返回的数据会作为上下文返回给你，请基于真实数据回答用户。',
    '',
    '请用专业、友好的语气回答问题，并提供实用的建议。回复时尽量使用 Markdown 格式使内容更易读。',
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

// ─── 生图提示词（升级版新增） ────────────────────────────────────────────────

/**
 * 封面图提示词生成器
 *
 * 根据选题生成适合作为公众号文章封面的英文提示词。
 * 输出纯英文提示词，方便直接传给 DALL-E 等图片生成模型。
 *
 * @param topic - 选题标题
 * @param style - 图片风格（realistic / illustration / minimal）
 */
export function getCoverImagePrompt(
  topic: string,
  style: 'realistic' | 'illustration' | 'minimal' = 'realistic',
): string {
  const styleHint = {
    realistic:
      'editorial photography, natural lighting, high detail, photorealistic, 35mm lens',
    illustration:
      'flat illustration, modern editorial style, soft colors, minimal lines',
    minimal:
      'minimalist composition, generous negative space, single focal point, muted palette',
  }[style];

  return `A cover image for an article about "${topic}". ${styleHint}. Aspect ratio 2.35:1, no text, no watermark, no people's faces visible.`;
}

/**
 * 文中插图提示词生成器
 *
 * 根据文章片段生成与之内容匹配的英文提示词。
 *
 * @param topic - 文章主题
 * @param contentSection - 文章片段（约 500 字）
 * @param style - 图片风格
 */
export function getImageGenerationPrompt(
  topic: string,
  contentSection: string,
  style: 'realistic' | 'illustration' | 'minimal' = 'illustration',
): string {
  const styleHint = {
    realistic: 'photorealistic, natural lighting, editorial photography',
    illustration: 'flat illustration, modern style, soft colors',
    minimal: 'minimalist, generous negative space, muted palette',
  }[style];

  // 截取前 200 字作为内容提示（避免提示词过长）
  const section = contentSection.slice(0, 200).replace(/\n+/g, ' ');

  return `An illustration for an article about "${topic}". The image should relate to this content: "${section}". ${styleHint}. Aspect ratio 3:2, no text, no watermark, no faces.`;
}

/**
 * 文章配图规划提示词
 *
 * 让 AI 分析文章内容，输出每张配图的位置和提示词。
 * 返回 JSON 格式，便于程序解析。
 *
 * @param topic - 文章主题
 * @param content - 文章完整内容
 * @param targetCount - 期望配图数量
 */
export function getImagePlanPrompt(
  topic: string,
  content: string,
  targetCount: number = 3,
): string {
  return `你是一个文章配图规划师。请分析以下文章内容，规划 ${targetCount} 张配图的位置和提示词。

文章主题：${topic}

文章内容：
${content}

要求：
1. 第一张图作为封面（isCover: true），放在 position 0
2. 其余图片均匀分布在文章中（按段落索引计算 position）
3. 每张图给出英文提示词，适合 DALL-E 3 生成
4. 提示词要具体、有画面感，避免抽象描述
5. 不要在图片中出现文字或人脸

请严格按照以下 JSON 数组格式输出，不要有任何其他文字：
[
  {
    "prompt": "english prompt for the image",
    "position": 0,
    "isCover": true
  },
  ...
]`;
}

// ─── 去AI味提示词（升级版新增） ──────────────────────────────────────────────

/**
 * 去AI味提示词
 *
 * 把 AI 生成的文章改写成更像真人写的风格。
 * 只改表达方式，不改事实数据。
 *
 * @param content - 原始 AI 生成内容
 */
export function getDeAIPrompt(content: string): string {
  return `你是一位资深的内容编辑，擅长把 AI 生成的文章改写得像真人写的。

请把下面这篇文章改写得更自然、更有真人感。

## 改写原则

1. **去除 AI 高频套话**：删除或替换「首先...其次...最后」「值得注意的是」「综上所述」「总而言之」「在...的过程中」「随着...的发展」等模板化句式。

2. **打破过度对仗排比**：AI 喜欢每段都搞 3 点对称结构，真人写作不会这么工整。可以合并、删除、改成不对称表达。

3. **加入口语化表达**：适当用「说实话」「讲真」「你想想」「老实讲」「我以前也以为」等口头语，但不要滥用，每段最多一处。

4. **变化句式长度**：AI 倾向于均匀的中长句。真人写作会长短交替，可以有 5 字短句，也可以有 30 字长句。

5. **加入个人视角**：第一人称感受、具体经历细节。比如「我上周试了一下，结果...」比「据了解...」更像真人。

6. **去除完美总结**：文章结尾不要强行升华，不要「让我们一起期待...」这类话。可以自然收束，甚至留个问题。

7. **保留事实准确性**：只改表达方式，不改事实数据。数字、名称、引用必须原样保留。

8. **保留 Markdown 结构**：标题、列表、加粗等格式保留，只改正文表达。

## 原文

${content}

## 输出要求

直接输出改写后的完整文章，不要任何解释、不要前后缀、不要「以下是改写后的内容」这种话。保留原文的 Markdown 结构。`;
}

// ─── 多渠道分发：平台封面图 prompt ────────────────────────────────

/**
 * 生成小红书封面图的英文 prompt
 *
 * 小红书封面特点：竖版 3:4、色彩鲜艳、有生活感、文字少
 */
export function getXiaohongshuCoverPrompt(title: string, contentDigest: string): string {
  return `A vertical book cover image for a Xiaohongshu (Little Red Book) post.
Title topic: "${title.slice(0, 60)}"
Content vibe: ${contentDigest.slice(0, 200)}

Style requirements:
- Vertical composition, 3:4 aspect ratio
- Bright, warm, lifestyle photography aesthetic
- Soft natural lighting, pastel color palette (pink, cream, beige tones)
- Cozy and inviting mood, like a curated lifestyle post
- Include subtle props or flat-lay elements related to the topic
- No text, no watermark, no people's faces
- Clean and minimal, with generous negative space at top for title overlay`;
}

/**
 * 生成头条号封面图的英文 prompt
 *
 * 头条号封面特点：横版 16:9、信息感强、偏新闻/资讯风格
 */
export function getToutiaoCoverPrompt(title: string, contentDigest: string): string {
  return `A wide cover image for a Toutiao (news feed) article.
Title topic: "${title.slice(0, 60)}"
Content vibe: ${contentDigest.slice(0, 200)}

Style requirements:
- Wide horizontal composition, 16:9 aspect ratio
- Editorial news photography aesthetic, professional and informative
- Strong visual hierarchy, clear focal point
- Slightly desaturated, documentary-style color grading
- Conveys authority and credibility
- No text, no watermark, no people's faces
- Suitable for mobile news feed display`;
}

