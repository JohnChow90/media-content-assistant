/**
 * 多格式文件导入工具
 *
 * 支持从 CSV、Markdown、TXT、Excel、Word 等格式解析数据，映射到系统数据结构。
 */

import * as XLSX from 'xlsx';

// ─── CSV 解析 ───────────────────────────────────────────────────────────────

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.split('\n').filter((l) => l.trim());
  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const headers = parseCSVLine(lines[0]);
  const rows = lines.slice(1)
    .filter((l) => l.trim())
    .map((line) => {
      const values = parseCSVLine(line);
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h.trim().toLowerCase()] = values[i] || '';
      });
      return row;
    });

  return { headers, rows };
}

// ─── Markdown 解析 ──────────────────────────────────────────────────────────

function parseMarkdown(text: string): { title: string; content: string } {
  const lines = text.split('\n');
  let title = '';
  let contentStart = 0;

  // 查找第一个 # 标题作为标题
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^#\s+(.+)/);
    if (match) {
      title = match[1].trim();
      contentStart = i + 1;
      break;
    }
  }

  // 如果没找到标题，使用第一行作为标题
  if (!title) {
    title = lines[0]?.trim() || '未命名文档';
    contentStart = 1;
  }

  const content = lines.slice(contentStart).join('\n').trim();
  return { title, content };
}

// ─── DOCX Text Extraction (best effort) ────────────────────────────────────

function extractDocxText(text: string): string {
  // .docx is a ZIP of XML files. Try to extract text from the raw content.
  // Look for text between XML tags in the document.xml part
  const paragraphs: string[] = [];

  // Match text between <w:t> and </w:t> tags (Word XML format)
  const textRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  let match;
  while ((match = textRegex.exec(text)) !== null) {
    paragraphs.push(match[1]);
  }

  if (paragraphs.length > 0) {
    return paragraphs.join('');
  }

  // Fallback: try to find any readable text
  const readable = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return readable;
}

// ─── XLSX 解析（使用 SheetJS） ─────────────────────────────────────────────
//
// 修复说明：
// 原实现用 TextDecoder 直接解码 xlsx 二进制然后正则匹配 XML 标签，
// 但 xlsx 是 ZIP 压缩格式（不是纯 XML），TextDecoder 解码得到乱码，正则根本匹配不到。
// 改用 SheetJS（xlsx 库）正确解压并解析，这是业界标准方案。
//
// 解析后转成 CSV 文本，复用 parseCSVImport 的字段映射逻辑，
// 自动识别运营数据/选题/文章等类型。

function parseXlsxToCSV(buffer: ArrayBuffer): string {
  const workbook = XLSX.read(buffer, { type: 'array' });

  // 取第一个 sheet（公众号后台导出的数据通常只有一个 sheet）
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Excel 文件中没有工作表');
  }
  const sheet = workbook.Sheets[sheetName];

  // sheet_to_json with header:1 返回二维数组（每行是单元格值数组）
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    blankrows: false,
    defval: '',
  });

  if (rows.length === 0) {
    throw new Error('Excel 工作表为空');
  }

  // 公众号后台导出的 Excel 常带合并单元格的大标题行（如"数据趋势概况(xxx-xxx)"），
  // 真正的列名表头在后面几行。这里智能跳过标题行，找到真正的表头。
  // 判断标准：某行同时包含"日期"(或 date)和至少 2 个非空单元格 → 认为是表头行
  // 如果找不到这种行，回退到第 1 行（保持原行为）
  let headerRowIndex = 0;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i].map((c) => String(c ?? '').trim().toLowerCase());
    const nonEmptyCount = row.filter((c) => c !== '').length;
    const hasDateCol = row.some((c) => c.includes('日期') || c === 'date' || c.includes('时间'));
    if (hasDateCol && nonEmptyCount >= 2) {
      headerRowIndex = i;
      break;
    }
  }

  // 从表头行开始截取，丢弃前面的标题行
  const dataRows = rows.slice(headerRowIndex);

  // 转成 CSV 文本，每个单元格用双引号包裹（处理含逗号的值）
  return dataRows
    .map((row) =>
      row
        .map((cell) => {
          const val = String(cell ?? '');
          if (val.includes(',') || val.includes('"') || val.includes('\n')) {
            return `"${val.replace(/"/g, '""')}"`;
          }
          return val;
        })
        .join(','),
    )
    .join('\n');
}

// ─── Main Import Function ──────────────────────────────────────────────────

export interface ImportResult {
  type: 'knowledge' | 'topics' | 'schedules' | 'analytics' | 'unknown';
  title?: string;
  /** 诊断用：解析出的原始表头（CSV/Excel 首行） */
  detectedHeaders?: string[];
  /** 诊断用：识别为哪种类型的原因 */
  detectedReason?: string;
  articles?: Array<{ title: string; category: string; tags: string[]; content: string }>;
  topics?: Array<{
    title: string;
    description: string;
    platform: string;
    priority: string;
    status: string;
    tags: string[];
    content: string;
  }>;
  schedules?: Array<{
    title: string;
    platform: string;
    date: string;
    time: string;
    notes: string;
  }>;
  analytics?: Array<{
    date: string;
    platform: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    followers: number;
    /** 当日发表文章篇数（公众号后台"发表篇数"列） */
    publishedCount?: number;
  }>;
  /** 文章明细统计（来自公众号"内容概况"区块，按文章标题聚合）
   *  analytics 模块导入时附带返回，不参与按日期聚合 */
  articleStats?: Array<{
    title: string;
    publishDate: string;
    platform: string;
    views: number;
    shares: number;
    favorites: number;
    likes: number;
    comments: number;
    channelCount: number;
  }>;
}

export async function parseImportFile(file: File, targetModule?: ImportModule): Promise<ImportResult> {
  const fileName = file.name.toLowerCase();

  // A5 缓解：xlsx 0.18.5 存在 ReDoS / Prototype Pollution 漏洞（npm 无补丁版本）。
  // 限制上传文件大小，降低 ReDoS 触发概率（攻击者需要构造超大/复杂 Excel 才能触发）。
  // 10MB 覆盖正常公众号后台导出的 Excel，超限拒绝。
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `文件过大（${(file.size / 1024 / 1024).toFixed(1)}MB），最大支持 10MB。` +
      '如需导入更大文件，请先拆分或在公众号后台导出时缩小时间范围。'
    );
  }

  // ── Text-based formats (.json, .csv, .md, .txt) ──
  const isTextFormat = fileName.endsWith('.json') || fileName.endsWith('.csv') || fileName.endsWith('.md') || fileName.endsWith('.markdown') || fileName.endsWith('.txt');

  if (isTextFormat) {
    const text = await file.text();

    if (fileName.endsWith('.json')) {
      try {
        const parsed = JSON.parse(text);
        return { type: 'unknown', ...parsed };
      } catch {
        throw new Error('JSON 格式无效');
      }
    }

    if (fileName.endsWith('.csv')) {
      return parseCSVImport(text, fileName, targetModule);
    }

    if (fileName.endsWith('.md') || fileName.endsWith('.markdown')) {
      const { title, content } = parseMarkdown(text);
      return {
        type: targetModule || 'knowledge',
        title,
        articles: [{
          title: title || file.name.replace(/\.(md|markdown)$/i, ''),
          category: '创作指南',
          tags: ['导入'],
          content,
        }],
      };
    }

    if (fileName.endsWith('.txt')) {
      const lines = text.split('\n').filter((l) => l.trim());
      const title = lines[0]?.replace(/^[#\s]*/, '').trim() || file.name.replace('.txt', '');
      const content = lines.slice(1).join('\n').trim() || text;
      return {
        type: targetModule || 'knowledge',
        title,
        articles: [{ title, category: '创作指南', tags: ['导入'], content }],
      };
    }
  }

  // ── Binary formats (.xlsx, .xls, .docx): read as ArrayBuffer ──
  const buffer = await file.arrayBuffer();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const decodedText = decoder.decode(buffer);

  if (fileName.endsWith('.docx')) {
    const content = extractDocxText(decodedText);
    const title = file.name.replace('.docx', '');
    return {
      type: targetModule || 'knowledge',
      title,
      articles: [{
        title,
        category: '创作指南',
        tags: ['导入', 'Word'],
        content: content || `[Word 文档] ${title}（${(file.size / 1024).toFixed(1)}KB）`,
      }],
    };
  }

  if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
    // 公众号后台导出的 Excel 含多个数据区块（趋势概况/来源概况/内容概况等），
    // 每个区块有自己的表头，直接转 CSV 会导致列名冲突。按区块拆分解析。
    return parseXlsxByBlocks(buffer, targetModule);
  }

  throw new Error(`不支持的文件格式: ${file.name}`);
}

/**
 * 按区块拆分解析公众号后台 Excel。
 *
 * 公众号后台导出的报表有两种布局：
 *
 * 1) 竖向多区块（旧格式）：同一列里依次堆叠多个区块，每个区块有自己的表头行
 *    标题行: 数据趋势概况(...)
 *    表头行: 日期 | 阅读人数 | ...
 *    数据行: ...
 *    (空行)
 *    标题行: 数据来源概况(...)
 *    表头行: 日期 | 渠道 | 阅读人数 | ...
 *    数据行: ...
 *
 * 2) 横向多区块（新格式，本次实际遇到）：同一行里横向拼接多个区块
 *    表头行: 日期 | 渠道 | 阅读人数 | (空) | 日期 | 分享人数 | 发表篇数 | (空) | 传播渠道 | 内容标题 | 阅读人数 | ...
 *    数据行: 2026-06-16 | 公众号消息 | 95 | | 2026-06-16 | 52 | 1 | | 全部 | 从WorkBuddy... | 15862 | ...
 *    也就是同一物理行实际塞了 3 张表：按渠道拆分阅读量(A) + 按日汇总分享/发表(B) + 按文章明细(C)
 *    陷阱：表头有重复列名（日期×2、阅读人数×2），用对象 key 映射会后者覆盖前者，导致数据错乱。
 *
 * 解析策略：
 * - 先按表头行的"空列"把列分组，识别出多个横向区块
 * - 对每个列区块独立按列读取，互不干扰
 * - 区块 A（含"渠道"列）：只取"渠道=全部"的行作为当日总阅读量
 * - 区块 B（含"分享人数"或"发表篇数"，无"渠道"）：每行一天，取分享/收藏/发表篇数
 * - 区块 C（含"内容标题"或"传播渠道"）：按文章明细，忽略不导入 analytics
 * - 按日期 merge A 和 B，输出每日 1 条聚合记录
 * - 同时兼容竖向多区块（每个表头行只有 1 个区块，循环处理所有表头行）
 */
function parseXlsxByBlocks(buffer: ArrayBuffer, targetModule?: ImportModule): ImportResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Excel 文件中没有工作表');
  }
  const sheet = workbook.Sheets[sheetName];

  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    blankrows: false,
    defval: '',
  });

  if (rows.length === 0) {
    throw new Error('Excel 工作表为空');
  }

  // 找到所有"表头行"（含"日期"且 ≥2 个非空单元格的行）
  // 竖向多区块情况下会有多个表头行；横向多区块情况下只有 1 个表头行（但内部有多个列区块）
  const headerRowIndexes: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i].map((c) => String(c ?? '').trim().toLowerCase());
    const nonEmptyCount = row.filter((c) => c !== '').length;
    const hasDateCol = row.some((c) => c.includes('日期') || c === 'date' || c.includes('时间'));
    if (hasDateCol && nonEmptyCount >= 2) {
      headerRowIndexes.push(i);
    }
  }

  if (headerRowIndexes.length === 0) {
    return parseCSVImport(parseXlsxToCSV(buffer), undefined, targetModule);
  }

  // 收集所有表头（供诊断用）
  const allHeaders: string[] = [];
  headerRowIndexes.forEach((idx) => {
    rows[idx].forEach((cell) => {
      const v = String(cell ?? '').trim();
      if (v && !allHeaders.includes(v)) allHeaders.push(v);
    });
  });

  // ─── analytics 模块：按列区块解析 + 按日期聚合 ───
  if (targetModule === 'analytics') {
    const parseNum = (val: string | undefined): number => {
      if (!val) return 0;
      const cleaned = String(val).replace(/[,\s]/g, '');
      if (cleaned.endsWith('%')) return 0;
      const num = Number(cleaned);
      return isNaN(num) ? 0 : num;
    };
    const normalizeDate = (val: string | undefined): string => {
      if (!val) return new Date().toISOString().slice(0, 10);
      const s = String(val).trim();
      // 处理 Excel 序列号（如 46188.33 = 2026-06-15）
      // 公众号后台"用户增长"报表的"时间"列常以序列号存储
      const asNum = Number(s);
      if (!isNaN(asNum) && asNum > 40000 && asNum < 100000) {
        const excelEpoch = Date.UTC(1899, 11, 30);
        const date = new Date(excelEpoch + asNum * 86400000);
        const y = date.getUTCFullYear();
        const m = String(date.getUTCMonth() + 1).padStart(2, '0');
        const d = String(date.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      // 处理 "20260628" 这种紧凑日期格式（区块 C 的"发表日期"列）
      const compact = s.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
      return s
        .replace(/\//g, '-')
        .replace(/(\d{4})-(\d{1,2})-(\d{1,2})/, (_, y, m, d) =>
          `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
    };

    // 按日期聚合的 Map
    const dateMap = new Map<string, {
      date: string;
      platform: string;
      views: number;
      likes: number;
      comments: number;
      shares: number;
      followers: number;
      publishedCount: number;
    }>();

    // 文章明细列表（来自区块 C，按文章标题聚合，不参与 dateMap）
    const articleStats: NonNullable<ImportResult['articleStats']> = [];

    const ensureDate = (date: string) => {
      if (!dateMap.has(date)) {
        dateMap.set(date, {
          date,
          platform: 'wechat',
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          followers: 0,
          publishedCount: 0,
        });
      }
      return dateMap.get(date)!;
    };

    // 遍历每个表头行（兼容竖向多区块），每个表头行内部按空列再切横向区块
    for (const headerIdx of headerRowIndexes) {
      const headerRow = rows[headerIdx].map((c) => String(c ?? '').trim());

      // 按空列把表头切成多个横向区块（每个区块有独立的 startCol 和 headers）
      const columnBlocks: Array<{ startCol: number; headers: string[] }> = [];
      let curStart = -1;
      let curHeaders: string[] = [];
      for (let i = 0; i <= headerRow.length; i++) {
        const h = i < headerRow.length ? headerRow[i].trim() : '';
        if (h !== '') {
          if (curStart === -1) {
            curStart = i;
            curHeaders = [];
          }
          curHeaders.push(h);
        } else if (curStart !== -1) {
          columnBlocks.push({ startCol: curStart, headers: curHeaders });
          curStart = -1;
          curHeaders = [];
        }
      }

      // 对每个列区块，判断类型并按列读取数据
      for (const block of columnBlocks) {
        const headersLower = block.headers.map((h) => h.toLowerCase());
        const hasChannel = headersLower.some((h) => h.includes('渠道'));
        const hasTitle = headersLower.some(
          (h) => h.includes('内容标题') || h.includes('文章标题'),
        );
        const hasDate = headersLower.some(
          (h) => h.includes('日期') || h.includes('发表日期') || h.includes('时间') || h === 'date',
        );
        if (!hasDate) continue;

        // 区块 C（内容明细）：不加入 analytics（避免按文章明细重复计算阅读量），
        // 但单独解析为 articleStats，供"最近发表文章"卡片使用
        if (hasTitle) {
          const titleIdx = headersLower.findIndex(
            (h) => h.includes('内容标题') || h.includes('文章标题') || h === '标题',
          );
          const publishDateIdx = headersLower.findIndex((h) => h.includes('发表日期'));
          const viewsIdxC = headersLower.findIndex(
            (h) => h.includes('阅读人数') || h.includes('阅读量') || h.includes('阅读次数'),
          );
          const sharesIdxC = headersLower.findIndex(
            (h) => h.includes('分享人数') || h.includes('分享'),
          );
          const favoritesIdxC = headersLower.findIndex(
            (h) => h.includes('收藏') || h.includes('favorites'),
          );
          const likesIdxC = headersLower.findIndex(
            (h) => h.includes('点赞') || h.includes('在看') || h.includes('likes'),
          );
          const commentsIdxC = headersLower.findIndex(
            (h) => h.includes('留言') || h.includes('评论') || h.includes('comments'),
          );
          const channelIdxC = headersLower.findIndex((h) => h.includes('传播渠道') || h.includes('渠道'));

          // 按文章标题聚合：同一篇文章会按传播渠道拆成多行，合并到一起
          // 注意：公众号"内容概况"报表里，传播渠道=全部 的那一行已经是各渠道阅读量之和，
          // 如果直接把所有渠道行累加会导致阅读量翻倍。所以采用策略：
          //   - 优先用"全部"行的阅读量作为该文章总阅读量
          //   - 如果没有"全部"行（早期文章阅读量太小没被汇总），才累加各渠道行
          const articleMap = new Map<string, {
            title: string;
            publishDate: string;
            platform: string;
            views: number;
            shares: number;
            favorites: number;
            likes: number;
            comments: number;
            channels: Set<string>;
            hasAllRow: boolean;      // 是否出现过"全部"渠道行
            allRowViews: number;     // "全部"行的阅读量
            allRowShares: number;
            allRowFavorites: number;
            allRowLikes: number;
            allRowComments: number;
          }>();

          const nextHeaderIdxC = headerRowIndexes.find((idx) => idx > headerIdx) ?? rows.length;
          for (let i = headerIdx + 1; i < nextHeaderIdxC; i++) {
            const rowValues = rows[i];
            if (!rowValues) continue;

            const titleRaw = titleIdx >= 0
              ? String(rowValues[block.startCol + titleIdx] ?? '').trim()
              : '';
            if (!titleRaw) continue;

            const publishDateRaw = publishDateIdx >= 0
              ? String(rowValues[block.startCol + publishDateIdx] ?? '').trim()
              : '';
            const publishDate = normalizeDate(publishDateRaw);
            const channel = channelIdxC >= 0
              ? String(rowValues[block.startCol + channelIdxC] ?? '').trim()
              : '';
            const isAllChannel = channel === '全部' || channel.toLowerCase() === 'all';
            const rowViews = viewsIdxC >= 0 ? parseNum(String(rowValues[block.startCol + viewsIdxC] ?? '')) : 0;
            const rowShares = sharesIdxC >= 0 ? parseNum(String(rowValues[block.startCol + sharesIdxC] ?? '')) : 0;
            const rowFavorites = favoritesIdxC >= 0 ? parseNum(String(rowValues[block.startCol + favoritesIdxC] ?? '')) : 0;
            const rowLikes = likesIdxC >= 0 ? parseNum(String(rowValues[block.startCol + likesIdxC] ?? '')) : 0;
            const rowComments = commentsIdxC >= 0 ? parseNum(String(rowValues[block.startCol + commentsIdxC] ?? '')) : 0;

            const existing = articleMap.get(titleRaw);
            if (existing) {
              if (isAllChannel) {
                // "全部"行覆盖累加值
                existing.hasAllRow = true;
                existing.allRowViews = rowViews;
                existing.allRowShares = rowShares;
                existing.allRowFavorites = rowFavorites;
                existing.allRowLikes = rowLikes;
                existing.allRowComments = rowComments;
              } else {
                // 累加各渠道行（如果已有"全部"行，累加值后续会被覆盖；没有就保留累加值）
                existing.views += rowViews;
                existing.shares += rowShares;
                existing.favorites += rowFavorites;
                existing.likes += rowLikes;
                existing.comments += rowComments;
              }
              if (channel) existing.channels.add(channel);
            } else {
              if (isAllChannel) {
                articleMap.set(titleRaw, {
                  title: titleRaw,
                  publishDate,
                  platform: 'wechat',
                  views: 0, // 累加值，先置 0
                  shares: 0,
                  favorites: 0,
                  likes: 0,
                  comments: 0,
                  channels: channel ? new Set([channel]) : new Set(),
                  hasAllRow: true,
                  allRowViews: rowViews,
                  allRowShares: rowShares,
                  allRowFavorites: rowFavorites,
                  allRowLikes: rowLikes,
                  allRowComments: rowComments,
                });
              } else {
                articleMap.set(titleRaw, {
                  title: titleRaw,
                  publishDate,
                  platform: 'wechat',
                  views: rowViews,
                  shares: rowShares,
                  favorites: rowFavorites,
                  likes: rowLikes,
                  comments: rowComments,
                  channels: channel ? new Set([channel]) : new Set(),
                  hasAllRow: false,
                  allRowViews: 0,
                  allRowShares: 0,
                  allRowFavorites: 0,
                  allRowLikes: 0,
                  allRowComments: 0,
                });
              }
            }
          }

          for (const stat of articleMap.values()) {
            // 如果有"全部"行，用"全部"行的值作为文章总阅读量；否则用累加值
            const finalViews = stat.hasAllRow ? stat.allRowViews : stat.views;
            const finalShares = stat.hasAllRow ? stat.allRowShares : stat.shares;
            const finalFavorites = stat.hasAllRow ? stat.allRowFavorites : stat.favorites;
            const finalLikes = stat.hasAllRow ? stat.allRowLikes : stat.likes;
            const finalComments = stat.hasAllRow ? stat.allRowComments : stat.comments;
            articleStats.push({
              title: stat.title,
              publishDate: stat.publishDate,
              platform: stat.platform,
              views: finalViews,
              shares: finalShares,
              favorites: finalFavorites,
              likes: finalLikes,
              comments: finalComments,
              channelCount: stat.channels.size,
            });
          }
          continue;
        }

        const dateIdx = headersLower.findIndex(
          (h) => h.includes('日期') || h.includes('发表日期') || h.includes('时间') || h === 'date',
        );
        const viewsIdx = headersLower.findIndex(
          (h) => h.includes('阅读人数') || h.includes('阅读量') || h.includes('阅读次数'),
        );
        const sharesIdx = headersLower.findIndex(
          (h) => h.includes('分享人数') || h.includes('分享'),
        );
        const publishedIdx = headersLower.findIndex((h) => h.includes('发表篇数'));
        const channelIdx = headersLower.findIndex((h) => h.includes('渠道'));
        const likesIdx = headersLower.findIndex(
          (h) => h.includes('点赞') || h.includes('在看'),
        );
        const commentsIdx = headersLower.findIndex(
          (h) => h.includes('留言') || h.includes('评论'),
        );
        const followersIdx = headersLower.findIndex(
          (h) =>
            // 优先匹配"净增"（用户增长报表的"净增关注人数"才是当日新增粉丝）
            h.includes('净增') && (h.includes('粉丝') || h.includes('关注')),
        );
        // 如果没有"净增"，退而求其次匹配"新增粉丝"/"新关注"
        const followersIdxFallback = followersIdx >= 0 ? followersIdx : headersLower.findIndex(
          (h) =>
            (h.includes('新增') || h.includes('新关注')) &&
            (h.includes('粉丝') || h.includes('关注')),
        );
        const finalFollowersIdx = followersIdx >= 0 ? followersIdx : followersIdxFallback;

        // 遍历数据行（直到下一个表头行为止）
        const nextHeaderIdx = headerRowIndexes.find((idx) => idx > headerIdx) ?? rows.length;
        for (let i = headerIdx + 1; i < nextHeaderIdx; i++) {
          const rowValues = rows[i];
          if (!rowValues) continue;

          const dateRaw = String(rowValues[block.startCol + dateIdx] ?? '').trim();
          if (!dateRaw || !dateRaw.match(/\d{4}/)) continue;
          // 跳过子表头行（数据行里又出现"日期"字样）
          if (dateRaw.toLowerCase().includes('日期')) continue;

          const date = normalizeDate(dateRaw);

          // 区块 A（按渠道拆分）：只取"全部"渠道作为当日总阅读量
          if (hasChannel && channelIdx >= 0) {
            const channel = String(rowValues[block.startCol + channelIdx] ?? '').trim();
            const isAll = channel === '全部' || channel.toLowerCase() === 'all' || channel === '总计';
            if (!isAll) continue; // 非"全部"渠道的行跳过，避免重复求和
            const entry = ensureDate(date);
            if (viewsIdx >= 0) {
              // "全部"渠道的阅读量就是当日汇总，直接赋值（不累加）
              entry.views = parseNum(String(rowValues[block.startCol + viewsIdx] ?? ''));
            }
            if (likesIdx >= 0) entry.likes = parseNum(String(rowValues[block.startCol + likesIdx] ?? ''));
            if (commentsIdx >= 0) entry.comments = parseNum(String(rowValues[block.startCol + commentsIdx] ?? ''));
            if (finalFollowersIdx >= 0) entry.followers = parseNum(String(rowValues[block.startCol + finalFollowersIdx] ?? ''));
          }
          // 区块 B（按日汇总，无渠道列）：每行一天，取分享/收藏/发表篇数
          else if (!hasChannel && (sharesIdx >= 0 || publishedIdx >= 0)) {
            const entry = ensureDate(date);
            if (sharesIdx >= 0) entry.shares = parseNum(String(rowValues[block.startCol + sharesIdx] ?? ''));
            if (publishedIdx >= 0) {
              entry.publishedCount = parseNum(String(rowValues[block.startCol + publishedIdx] ?? ''));
            }
            if (likesIdx >= 0) entry.likes = parseNum(String(rowValues[block.startCol + likesIdx] ?? ''));
            if (commentsIdx >= 0) entry.comments = parseNum(String(rowValues[block.startCol + commentsIdx] ?? ''));
            if (finalFollowersIdx >= 0) entry.followers = parseNum(String(rowValues[block.startCol + finalFollowersIdx] ?? ''));
            // 区块 B 也可能有阅读量列（按日汇总的），如果区块 A 没填过就用它
            if (viewsIdx >= 0 && entry.views === 0) {
              entry.views = parseNum(String(rowValues[block.startCol + viewsIdx] ?? ''));
            }
          }
          // 区块 D（用户增长数据：含"净增关注/新关注"列，无渠道/分享/发表）：按日期记录 followers
          else if (!hasChannel && finalFollowersIdx >= 0) {
            const entry = ensureDate(date);
            entry.followers = parseNum(String(rowValues[block.startCol + finalFollowersIdx] ?? ''));
          }
          // 其他情况（只有日期+阅读量，无渠道无分享无发表）：按日期聚合
          else if (viewsIdx >= 0) {
            const entry = ensureDate(date);
            entry.views += parseNum(String(rowValues[block.startCol + viewsIdx] ?? ''));
          }
        }
      }
    }

    const analytics: ImportResult['analytics'] = Array.from(dateMap.values());
    analytics.sort((a, b) => a.date.localeCompare(b.date));

    return {
      type: 'analytics',
      analytics,
      articleStats,
      detectedHeaders: allHeaders,
      detectedReason: `按列区块解析，共 ${headerRowIndexes.length} 个表头行，按日期聚合后导入 ${analytics.length} 条运营数据，附带 ${articleStats.length} 篇文章明细`,
    };
  }

  // 其他模块暂不支持多区块，回退到 CSV 解析
  const csvText = parseXlsxToCSV(buffer);
  return parseCSVImport(csvText, undefined, targetModule);
}

/**
 * CSV/Excel 导入支持的模块类型。
 * 用户在 UI 上选择目标模块，不再自动识别。
 */
export type ImportModule = 'analytics' | 'topics' | 'schedules' | 'knowledge';

/**
 * 各模块期望的列名（用于 UI 提示，不参与识别决策）
 */
export const MODULE_EXPECTED_COLUMNS: Record<ImportModule, string[]> = {
  analytics: ['日期', '阅读量/阅读人数', '点赞/在看', '留言/评论', '分享/转发', '粉丝数'],
  topics: ['标题', '描述', '平台', '优先级', '标签'],
  schedules: ['标题', '日期', '时间', '平台', '备注'],
  knowledge: ['标题', '内容', '分类', '标签'],
};

function parseCSVImport(text: string, _fileName?: string, targetModule?: ImportModule): ImportResult {
  const { headers, rows } = parseCSV(text);

  if (rows.length === 0) {
    throw new Error('CSV 文件没有数据行');
  }

  const headerStr = headers.join(',').toLowerCase();

  // 用户必须明确选择目标模块，不再自动识别
  if (!targetModule) {
    throw new Error('请先选择导入到哪个模块');
  }

  // Map Chinese/English headers to unified English keys
  const mapRow = (row: Record<string, string>): Record<string, string> => {
    const mapped: Record<string, string> = {};
    for (const [key, val] of Object.entries(row)) {
      const k = key.toLowerCase();
      if (k.includes('标题') || k.includes('title') || k.includes('name') || k === '标题' || k === 'title') mapped.title = val;
      else if (k.includes('描述') || k.includes('description') || k.includes('desc')) mapped.description = val;
      else if (k.includes('内容') || k.includes('content') || k.includes('正文')) mapped.content = val;
      else if (k.includes('分类') || k.includes('category')) mapped.category = val;
      else if (k.includes('标签') || k.includes('tag') || k.includes('keyword')) mapped.tags = val;
      else if (k.includes('平台') || k.includes('platform')) mapped.platform = val;
      else if (k.includes('优先级') || k.includes('priority') || k.includes('优先')) mapped.priority = val;
      else if (k.includes('状态') || k.includes('status')) mapped.status = val;
      else if (k.includes('日期') || k.includes('date') || k === 'date' || k === '时间') mapped.date = val;
      else if (k.includes('时间') || k.includes('time')) mapped.time = val;
      else if (k.includes('备注') || k.includes('notes') || k.includes('note')) mapped.notes = val;
      // Analytics fields
      else if (k.includes('阅读') || k.includes('浏览') || k.includes('曝光') || k.includes('展现') || k.includes('views') || k.includes('pv')) mapped.views = val;
      else if (k.includes('点赞') || k.includes('在看') || k.includes('likes')) mapped.likes = val;
      else if (k.includes('评论') || k.includes('留言') || k.includes('comments')) mapped.comments = val;
      else if (k.includes('转发') || k.includes('分享') || k.includes('shares')) mapped.shares = val;
      // followers 优先匹配"净增"（用户增长报表的"净增关注人数"才是当日新增粉丝）
      else if ((k.includes('净增') || k.includes('新增')) && (k.includes('粉丝') || k.includes('关注'))) mapped.followers = val;
      else if (k.includes('新关注') && (k.includes('粉丝') || k.includes('关注'))) mapped.followers = val;
      else if (k.includes('粉丝') || k.includes('followers') || k.includes('关注')) mapped.followers = val;
      else mapped[key] = val;
    }
    return mapped;
  };

  const reason = `用户选择导入到模块: ${targetModule}`;

  // ── 运营数据 ──
  if (targetModule === 'analytics') {
    const normalizeDateCSV = (val: string | undefined): string => {
      if (!val) return new Date().toISOString().slice(0, 10);
      const s = String(val).trim();
      // 处理 Excel 序列号（CSV 导出时可能保留为数字字符串）
      const asNum = Number(s);
      if (!isNaN(asNum) && asNum > 40000 && asNum < 100000) {
        const excelEpoch = Date.UTC(1899, 11, 30);
        const date = new Date(excelEpoch + asNum * 86400000);
        const y = date.getUTCFullYear();
        const m = String(date.getUTCMonth() + 1).padStart(2, '0');
        const d = String(date.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      return s.replace(/\//g, '-').replace(/(\d{4})-(\d{1,2})-(\d{1,2})/, (_, y, m, d) => `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
    };
    const analytics = rows.map((row) => {
      const m = mapRow(row);
      const parseNum = (val: string | undefined): number => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[,\s]/g, '');
        if (cleaned.endsWith('%')) return 0;
        const num = Number(cleaned);
        return isNaN(num) ? 0 : num;
      };
      return {
        date: normalizeDateCSV(m.date),
        platform: 'wechat',
        views: parseNum(m.views),
        likes: parseNum(m.likes),
        comments: parseNum(m.comments),
        shares: parseNum(m.shares),
        followers: parseNum(m.followers),
      };
    });
    return { type: 'analytics', analytics, detectedHeaders: headers, detectedReason: reason };
  }

  // ── 选题 ──
  if (targetModule === 'topics') {
    const topics = rows.map((row) => {
      const m = mapRow(row);
      return {
        title: m.title || '未命名选题',
        description: m.description || '',
        platform: m.platform || 'wechat',
        priority: (m.priority === 'high' || m.priority === 'urgent' || m.priority === 'medium' || m.priority === 'low'
          ? m.priority : 'medium'),
        status: 'idea',
        tags: m.tags ? m.tags.split(/[,，、]/).map((t: string) => t.trim()).filter(Boolean) : [],
        content: m.content || '',
      };
    });
    return { type: 'topics', topics, detectedHeaders: headers, detectedReason: reason };
  }

  // ── 排期 ──
  if (targetModule === 'schedules') {
    const schedules = rows.map((row) => {
      const m = mapRow(row);
      return {
        title: m.title || '未命名排期',
        platform: 'wechat',
        date: m.date || new Date().toISOString().slice(0, 10),
        time: m.time || '',
        notes: m.notes || '',
      };
    });
    return { type: 'schedules', schedules, detectedHeaders: headers, detectedReason: reason };
  }

  // ── 知识文章（默认） ──
  const articles = rows.map((row) => {
    const m = mapRow(row);
    return {
      title: m.title || '未命名文章',
      category: m.category || '创作指南',
      tags: m.tags ? m.tags.split(/[,，、]/).map((t: string) => t.trim()).filter(Boolean) : ['导入'],
      content: m.content || m.description || JSON.stringify(row),
    };
  });
  return { type: 'knowledge', articles, detectedHeaders: headers, detectedReason: reason };
}
