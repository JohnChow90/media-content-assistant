"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import { PLATFORMS } from "@/lib/constants/platforms";

const CATEGORIES = ["全部", "科技", "财经", "文化", "教育", "健康", "娱乐"];

const SORT_OPTIONS = [
  { value: "heat_desc", label: "热度最高" },
  { value: "newest", label: "最新发布" },
] as const;

interface TopicFilterProps {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  platform: string;
  onPlatformChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
}

export function TopicFilter({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  platform,
  onPlatformChange,
  sort,
  onSortChange,
}: TopicFilterProps) {
  return (
    <div className="flex flex-wrap gap-3 items-center">
      {/* 搜索输入 */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="搜索热点..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 w-[200px]"
        />
      </div>

      {/* 分类筛选 */}
      <Select value={category} onValueChange={(v) => v && onCategoryChange(v)}>
        <SelectTrigger>
          <Filter className="size-4 text-muted-foreground" />
          <SelectValue placeholder="分类" />
        </SelectTrigger>
        <SelectContent>
          {CATEGORIES.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* 平台筛选 */}
      <Select value={platform} onValueChange={(v) => v && onPlatformChange(v)}>
        <SelectTrigger>
          <SelectValue placeholder="平台" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="全部">全部</SelectItem>
          {PLATFORMS.map((p) => (
            <SelectItem key={p.code} value={p.code}>
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* 排序 */}
      <Select value={sort} onValueChange={(v) => v && onSortChange(v)}>
        <SelectTrigger>
          <SelectValue placeholder="排序" />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
