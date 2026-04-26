import { describe, it, expect } from 'vitest';
import { cn, formatNumber, getStatusLabel, getStatusColor, getFileIcon } from '../lib/utils.js';

describe('utils.js', () => {
  it('cn should join strings', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('formatNumber should format numbers', () => {
    expect(formatNumber(500)).toBe('500');
    expect(formatNumber(1500)).toBe('1.5k');
    expect(formatNumber(15000)).toBe('1.5万');
  });

  it('getStatusLabel should map statuses', () => {
    expect(getStatusLabel('published')).toBe('已发布');
  });

  it('getStatusColor should map statuses to color classes', () => {
    expect(getStatusColor('draft')).toBe('bg-gray-100 text-gray-500');
  });

  it('getFileIcon should map types to icons', () => {
    expect(getFileIcon('document')).toBe('📄');
  });
});
