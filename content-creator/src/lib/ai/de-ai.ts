/**
 * 去AI味 - 规则预处理（升级版新增）
 *
 * 在调 AI 重写之前，先做一轮规则替换，去除最高频的 AI 套话。
 * 这样可以减少 AI 重写的工作量，提升整体效果。
 *
 * 注意：规则预处理只做"安全替换"，不会改变事实数据。
 * 完整的去AI味流程是：规则预处理 → AI 重写（流式输出）。
 */

/**
 * 高频 AI 套话替换规则
 *
 * 每条规则：[匹配正则, 替换文本]
 * 替换文本为空字符串表示直接删除。
 */
const REPLACE_RULES: Array<[RegExp, string]> = [
  // 「首先...其次...最后」模板化连接词
  [/首先[，,]?\s*/g, ''],
  [/其次[，,]?\s*/g, ''],
  [/最后[，,]?\s*/g, ''],
  [/再次[，,]?\s*/g, ''],

  // 「值得注意的是」「需要注意的是」等套话
  [/值得注意的是[，,]?\s*/g, ''],
  [/需要注意的是[，,]?\s*/g, ''],
  [/需要指出的是[，,]?\s*/g, ''],
  [/不容忽视的是[，,]?\s*/g, ''],

  // 「综上所述」「总而言之」等总结套话
  [/综上所述[，,]?\s*/g, ''],
  [/总而言之[，,]?\s*/g, ''],
  [/总的说来[，,]?\s*/g, ''],
  [/总的来说[，,]?\s*/g, ''],

  // 「在...的过程中」「随着...的发展」
  [/在([^，。\n]{2,15})的过程中/g, '$1时'],
  [/随着([^，。\n]{2,15})的发展[，,]?\s*/g, '$1发展到今天，'],

  // 「让我们一起期待」「让我们...」
  [/让我们一起期待[^。\n]*[。]?\s*/g, ''],
  [/让我们([^，。\n]{2,15})[。]?\s*/g, ''],

  // 「据了解」「据悉」等模糊信息源
  [/据了解[，,]?\s*/g, ''],
  [/据悉[，,]?\s*/g, ''],

  // 「众所周知」
  [/众所周知[，,]?\s*/g, ''],

  // 「不仅...而且」过度对仗（轻度替换，保留语义）
  [/不仅([^，。\n]{2,20})，而且([^，。\n]{2,20})/g, '$1，也$2'],
];

/**
 * 规则预处理：去除高频 AI 套话
 *
 * @param content - 原始内容
 * @returns 预处理后的内容
 */
export function preprocessDeAI(content: string): string {
  let result = content;

  for (const [pattern, replacement] of REPLACE_RULES) {
    result = result.replace(pattern, replacement);
  }

  // 清理多余空行（连续 3 个以上换行合并为 2 个）
  result = result.replace(/\n{3,}/g, '\n\n');

  // 清理行首多余空格（保留 Markdown 缩进）
  result = result.replace(/\n {4,}/g, '\n  ');

  return result;
}

/**
 * 检测内容的「AI 味」分数
 *
 * 通过统计 AI 套话出现次数，给出 0-100 的分数：
 * - 0-20：基本没有 AI 味
 * - 21-50：有一定 AI 味
 * - 51-100：AI 味较重
 *
 * 可用于工作流中决定是否需要调去AI味步骤。
 */
export function detectAIFlavor(content: string): {
  score: number;
  hits: Array<{ pattern: string; count: number }>;
} {
  const detectPatterns = [
    { pattern: '首先', regex: /首先/g },
    { pattern: '其次', regex: /其次/g },
    { pattern: '最后', regex: /最后/g },
    { pattern: '值得注意的是', regex: /值得注意的是/g },
    { pattern: '综上所述', regex: /综上所述/g },
    { pattern: '总而言之', regex: /总而言之/g },
    { pattern: '据了解', regex: /据了解/g },
    { pattern: '众所周知', regex: /众所周知/g },
    { pattern: '让我们一起', regex: /让我们一起/g },
    { pattern: '在...的过程中', regex: /在[^，。\n]{2,15}的过程中/g },
    { pattern: '随着...的发展', regex: /随着[^，。\n]{2,15}的发展/g },
    { pattern: '不仅...而且', regex: /不仅[^，。\n]{2,20}，而且/g },
  ];

  const hits: Array<{ pattern: string; count: number }> = [];
  let totalCount = 0;

  for (const { pattern, regex } of detectPatterns) {
    const matches = content.match(regex);
    if (matches && matches.length > 0) {
      hits.push({ pattern, count: matches.length });
      totalCount += matches.length;
    }
  }

  // 每 1 个套话命中加 8 分，上限 100
  const score = Math.min(100, totalCount * 8);

  return { score, hits };
}
