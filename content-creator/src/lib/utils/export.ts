/**
 * 数据导出工具
 *
 * 支持将选题、排期等数据导出为 CSV/JSON 文件下载，
 * 方便线下分析、生成报告和数据备份。
 */

export type ExportFormat = 'csv' | 'json';

interface ColumnDef<T> {
  key: keyof T | string;
  label: string;
  /** 自定义格式化函数 */
  format?: (value: unknown, row: T) => string;
}

/**
 * 将数据导出为文件并触发下载
 */
export function downloadFile(
  content: string,
  filename: string,
  mimeType: string = 'text/plain;charset=utf-8',
): void {
  if (typeof document === 'undefined') return;

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 将对象数组导出为 CSV
 */
export function exportToCSV<T extends Record<string, unknown>>(
  data: T[],
  columns: ColumnDef<T>[],
  filename: string = 'export.csv',
): void {
  if (data.length === 0) return;

  // BOM 确保 Excel 正确识别 UTF-8 中文
  let csv = '\uFEFF';

  // 表头
  csv += columns.map((c) => escapeCSV(c.label)).join(',') + '\n';

  // 数据行
  for (const row of data) {
    csv +=
      columns
        .map((c) => {
          const value = getNestedValue(row, c.key as string);
          const text = c.format ? c.format(value, row) : String(value ?? '');
          return escapeCSV(text);
        })
        .join(',') + '\n';
  }

  downloadFile(csv, filename, 'text/csv;charset=utf-8');
}

/**
 * 将对象数组导出为 JSON
 */
export function exportToJSON<T>(
  data: T[],
  filename: string = 'export.json',
): void {
  const json = JSON.stringify(data, null, 2);
  downloadFile(json, filename, 'application/json;charset=utf-8');
}

/** CSV 转义（处理逗号、引号、换行） */
function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return '"' + value.replace(/"/g, '""') + '"';
  }
  return value;
}

/** 获取嵌套属性值（支持 a.b.c 路径） */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((current, key) => {
    if (current && typeof current === 'object') {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj as unknown);
}
