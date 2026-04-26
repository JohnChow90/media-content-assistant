import { describe, it, expect } from 'vitest';
import { cn, formatNumber, getStatusLabel, getStatusColor, getFileIcon } from '../lib/utils.js';

describe('utils.js', () => {
  it('cn joins strings', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('formatNumber formats numbers', () => {
    expect(formatNumber(500)).toBe('500');
    expect(formatNumber(1500)).toBe('1.5k');
    expect(formatNumber(15000)).toBe('1.5万');
  });

  it('getStatusLabel maps statuses', () => {
    expect(getStatusLabel('published')).toBe('已发布');
  });

  it('getStatusColor maps statuses', () => {
    expect(getStatusColor('draft')).toBe('bg-gray-100 text-gray-500');
  });

  it('getFileIcon maps types', () => {
    expect(getFileIcon('document')).toBe('📄');
  });
});
