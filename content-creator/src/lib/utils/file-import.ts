/**
 * 多格式文件导入工具
 *
 * 支持从 CSV、Markdown、TXT 等格式解析数据，映射到系统数据结构。
 */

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

// ─── XLSX Text Extraction (best effort) ────────────────────────────────────

function extractXlsxText(text: string): string {
  // .xlsx is a ZIP of XML files. Try to extract shared strings and rebuild row structure.
  // Shared strings are indexed; cells reference them by index.
  const sharedStrings: string[] = [];

  // Extract shared strings in order
  const siRegex = /<si>[\s\S]*?<t[^>]*>([^<]*)<\/t>[\s\S]*?<\/si>/g;
  let match;
  while ((match = siRegex.exec(text)) !== null) {
    sharedStrings.push(match[1]);
  }

  if (sharedStrings.length > 0) {
    // Try to find sheet data with cell references like <c r="A1" t="s"><v>0</v></c>
    // The "t=s" means the value is a shared string index
    // Also look for inline rows
    const sheetRegex = /<row r="(\d+)"[\s\S]*?<\/row>/g;
    const rows: Map<number, string[]> = new Map();
    let rowMatch;

    while ((rowMatch = sheetRegex.exec(text)) !== null) {
      const rowNum = parseInt(rowMatch[1], 10);
      const rowXml = rowMatch[0];
      const cells: string[] = [];

      // Find cell values
      const cellRegex = /<c[\s\S]*?<v>([^<]+)<\/v>[\s\S]*?<\/c>/g;
      let cellMatch;
      while ((cellMatch = cellRegex.exec(rowXml)) !== null) {
        const val = cellMatch[1];
        // Check if there's a type attribute
        const typeMatch = cellMatch[0].match(/t="([^"]+)"/);
        if (typeMatch && typeMatch[1] === 's') {
          // Shared string reference
          const idx = parseInt(val, 10);
          cells.push(sharedStrings[idx] || '');
        } else if (typeMatch && (typeMatch[1] === 'str' || typeMatch[1] === 'inlineStr')) {
          // Inline string
          const inlineMatch = cellMatch[0].match(/<t[^>]*>([^<]*)<\/t>/);
          cells.push(inlineMatch ? inlineMatch[1] : val);
        } else {
          // Numeric value
          cells.push(val);
        }
      }

      if (cells.length > 0) {
        rows.set(rowNum, cells);
      }
    }

    // If we found structured rows, join as CSV
    if (rows.size > 1) {
      const sortedRows = Array.from(rows.entries()).sort(([a], [b]) => a - b);
      return sortedRows.map(([, cells]) => cells.join(',')).join('\n');
    }

    // Row-based parsing didn't work; try column-based
    // Some XLSX files use a flat structure without explicit rows
    // Try to group by row number from cell references like "A1", "B2"
    const cellRefRegex = /<c r="([A-Z]+)(\d+)"[\s\S]*?<v>([^<]+)<\/v>/g;
    const cellRows: Map<number, Map<string, string>> = new Map();
    let refMatch;
    while ((refMatch = cellRefRegex.exec(text)) !== null) {
      const col = refMatch[1];
      const rowNum = parseInt(refMatch[2], 10);
      const val = refMatch[3];
      // Check if shared string
      const typeAttr = refMatch[0].match(/t="([^"]+)"/);
      const cellVal = typeAttr && typeAttr[1] === 's' ? (sharedStrings[parseInt(val, 10)] || '') : val;

      if (!cellRows.has(rowNum)) cellRows.set(rowNum, new Map());
      cellRows.get(rowNum)!.set(col, cellVal);
    }

    if (cellRows.size > 1) {
      // Get sorted column headers
      const allCols = new Set<string>();
      cellRows.forEach((cols) => cols.forEach((_, col) => allCols.add(col)));
      const sortedCols = Array.from(allCols).sort();

      const sortedRows = Array.from(cellRows.entries()).sort(([a], [b]) => a - b);
      return sortedRows.map(([, cols]) =>
        sortedCols.map((col) => cols.get(col) || '').join(',')
      ).join('\n');
    }

    // Last resort: shared strings as flat text
    return sharedStrings.join('\n');
  }

  // Match inline text in cells (for XLSX without shared strings)
  const inlineRegex = /<c[\s\S]*?<t[^>]*>([^<]*)<\/t>[\s\S]*?<\/c>/g;
  const inlineResults: string[] = [];
  while ((match = inlineRegex.exec(text)) !== null) {
    inlineResults.push(match[1]);
  }

  if (inlineResults.length > 0) {
    return inlineResults.join('\n');
  }

  // Fallback: strip XML tags
  const readable = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return readable;
}

// ─── Main Import Function ──────────────────────────────────────────────────

export interface ImportResult {
  type: 'knowledge' | 'topics' | 'schedules' | 'analytics' | 'unknown';
  title?: string;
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
  }>;
}

export async function parseImportFile(file: File): Promise<ImportResult> {
  const fileName = file.name.toLowerCase();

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
      return parseCSVImport(text, fileName);
    }

    if (fileName.endsWith('.md') || fileName.endsWith('.markdown')) {
      const { title, content } = parseMarkdown(text);
      return {
        type: 'knowledge',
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
        type: 'knowledge',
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
      type: 'knowledge',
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
    const content = extractXlsxText(decodedText);
    const lines = content.split('\n').filter((l) => l.trim());
    const hasCSV = lines.length > 1 && lines.some((l) => l.includes(','));

    if (hasCSV) {
      return parseCSVImport(lines.join('\n'), fileName);
    }

    if (lines.length > 1) {
      return {
        type: 'knowledge',
        title: file.name.replace(/\.(xlsx|xls)$/i, ''),
        articles: [{
          title: file.name.replace(/\.(xlsx|xls)$/i, ''),
          category: '创作指南',
          tags: ['导入', 'Excel'],
          content: `[Excel 表格] ${file.name}\n\n${content}\n\n提示：如需精确导入数据到仪表盘，请将 Excel 另存为 CSV 格式后再导入。`,
        }],
      };
    }

    throw new Error('无法从 Excel 文件中提取数据。请将文件另存为 CSV（文件→另存为→CSV UTF-8）后导入。');
  }

  throw new Error(`不支持的文件格式: ${file.name}`);
}

function parseCSVImport(text: string, _fileName?: string): ImportResult {
  const { headers, rows } = parseCSV(text);

  if (rows.length === 0) {
    throw new Error('CSV 文件没有数据行');
  }

  const headerStr = headers.join(',').toLowerCase();

  // Auto-detect: analytics data has date + views/likes/followers
  const hasDate = headerStr.includes('date') || headerStr.includes('日期');
  const hasViews = headerStr.includes('views') || headerStr.includes('阅读') || headerStr.includes('浏览量') || headerStr.includes('阅读量');
  const hasFollowers = headerStr.includes('followers') || headerStr.includes('粉丝') || headerStr.includes('关注');
  const isAnalytics = (hasDate || hasViews || hasFollowers) && rows.length > 1;

  // Auto-detect: topics have title, description, priority fields
  const isTopics = (headerStr.includes('title') || headerStr.includes('选题') || headerStr.includes('标题')) && !isAnalytics;
  const isKnowledge = (headerStr.includes('content') || headerStr.includes('内容')) &&
    (headerStr.includes('title') || headerStr.includes('标题')) && !isAnalytics;
  const isSchedules = (headerStr.includes('date') || headerStr.includes('日期') || headerStr.includes('排期')) && !isAnalytics;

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
      else if (k.includes('阅读量') || k.includes('浏览量') || k.includes('views') || k.includes('阅读')) mapped.views = val;
      else if (k.includes('点赞') || k.includes('在看') || k.includes('likes')) mapped.likes = val;
      else if (k.includes('评论') || k.includes('留言') || k.includes('comments')) mapped.comments = val;
      else if (k.includes('转发') || k.includes('分享') || k.includes('shares')) mapped.shares = val;
      else if (k.includes('新增粉丝') || k.includes('粉丝') || k.includes('followers') || k.includes('关注')) mapped.followers = val;
      else mapped[key] = val;
    }
    return mapped;
  };

  // Import as analytics data
  if (isAnalytics) {
    const analytics = rows.map((row) => {
      const m = mapRow(row);
      const parseNum = (val: string | undefined): number => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[,\s]/g, '');
        // Handle percentage values like "12.5%"
        if (cleaned.endsWith('%')) return 0;
        const num = Number(cleaned);
        return isNaN(num) ? 0 : num;
      };
      return {
        date: m.date ? m.date.replace(/\//g, '-').replace(/(\d{4})-(\d{1,2})-(\d{1,2})/, (_, y, m, d) => `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`) : new Date().toISOString().slice(0, 10),
        platform: 'wechat',
        views: parseNum(m.views),
        likes: parseNum(m.likes),
        comments: parseNum(m.comments),
        shares: parseNum(m.shares),
        followers: parseNum(m.followers),
      };
    });
    return { type: 'analytics', analytics };
  }

  if (isTopics) {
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
    return { type: 'topics', topics };
  }

  if (isSchedules) {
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
    return { type: 'schedules', schedules };
  }

  // Default: import as knowledge articles
  if (isKnowledge || true) {
    const articles = rows.map((row) => {
      const m = mapRow(row);
      return {
        title: m.title || '未命名文章',
        category: m.category || '创作指南',
        tags: m.tags ? m.tags.split(/[,，、]/).map((t: string) => t.trim()).filter(Boolean) : ['导入'],
        content: m.content || m.description || JSON.stringify(row),
      };
    });
    return { type: 'knowledge', articles };
  }

  throw new Error('无法识别 CSV 数据结构，请确保包含 title/标题 列');
}
