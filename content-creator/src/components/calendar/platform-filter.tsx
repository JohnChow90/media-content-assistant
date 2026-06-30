'use client';

interface PlatformFilterProps {
  selected: string | null;
  onChange: (platform: string | null) => void;
}

export function PlatformFilter({ selected, onChange }: PlatformFilterProps) {
  // 微信公众号是唯一平台，不需筛选
  return null;
}
