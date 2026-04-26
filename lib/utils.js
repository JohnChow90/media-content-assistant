// Minimal, dependency-free className helper compatible with unit tests
export function cn(...inputs) {
  const parts = [];
  for (const inpt of inputs) {
    if (inpt == null) continue;
    if (typeof inpt === 'string' || typeof inpt === 'number') {
      parts.push(String(inpt));
    } else if (Array.isArray(inpt)) {
      parts.push(...inpt.map((x) => (typeof x === 'string' || typeof x === 'number' ? String(x) : ''))
        .filter(Boolean));
    } else if (typeof inpt === 'object') {
      for (const [k, v] of Object.entries(inpt)) {
        if (v) parts.push(k);
      }
    }
  }
  return parts.join(' ').trim();
}

export function formatNumber(num) {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
}

export function getStatusColor(status) {
  const colors = {
    published: 'bg-emerald-50 text-emerald-600',
    draft: 'bg-gray-100 text-gray-500',
    scheduled: 'bg-blue-50 text-blue-600',
    planned: 'bg-orange-50 text-orange-500',
  };
  return colors[status] || 'bg-gray-100 text-gray-500';
}

export function getStatusLabel(status) {
  const labels = {
    published: '已发布',
    draft: '草稿',
    scheduled: '已排期',
    planned: '已计划',
  };
  return labels[status] || status;
}

export function getFileIcon(type) {
  const icons = {
    document: '📄',
    image: '🖼️',
    audio: '🎵',
    video: '🎬',
  };
  return icons[type] || '📁';
}
