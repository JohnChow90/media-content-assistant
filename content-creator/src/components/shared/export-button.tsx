"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  exportToCSV,
  exportToJSON,
  type ExportFormat,
} from "@/lib/utils/export";

interface ColumnDef<T> {
  key: keyof T | string;
  label: string;
  format?: (value: unknown, row: T) => string;
}

interface ExportButtonProps<T extends Record<string, unknown>> {
  /** 数据获取函数 */
  getData: () => T[] | Promise<T[]>;
  /** CSV 列定义 */
  columns?: ColumnDef<T>[];
  /** 文件名（不含扩展名） */
  filename?: string;
  /** 导出格式 */
  format?: ExportFormat;
  /** 按钮文案 */
  label?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 按钮样式变体 */
  variant?: "default" | "outline" | "ghost";
  /** 按钮尺寸 */
  size?: "default" | "sm" | "icon-xs";
}

/**
 * 通用的数据导出按钮组件
 *
 * 传入数据获取函数和列定义，点击后下载 CSV/JSON 文件。
 */
export function ExportButton<T extends Record<string, unknown>>({
  getData,
  columns,
  filename = "export",
  format = "csv",
  label,
  disabled = false,
  variant = "ghost",
  size = "icon-xs",
}: ExportButtonProps<T>) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      const data = await getData();
      if (data.length === 0) return;

      if (format === "json") {
        exportToJSON(data, `${filename}.json`);
      } else if (columns && columns.length > 0) {
        exportToCSV(data, columns, `${filename}.csv`);
      }
    } catch (error) {
      console.error("[ExportButton] 导出失败:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleExport}
      disabled={disabled || loading}
      title={label || `导出${format.toUpperCase()}`}
    >
      {loading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Download className="size-3.5" />
      )}
      {label && <span className="ml-1.5">{label}</span>}
    </Button>
  );
}
