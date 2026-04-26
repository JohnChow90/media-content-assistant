import { cn, formatNumber, getStatusLabel, getStatusColor, getFileIcon } from '../lib/utils.js';

function assertEqual(a, b, name) {
  if (a === b) console.log(`OK: ${name}`);
  else {
    console.error(`FAIL: ${name} - expected ${b}, got ${a}`);
    process.exitCode = 1;
  }
}

console.log('Running unit-utils tests...');
assertEqual(cn('a', 'b'), 'a b', 'cn("a","b")');
assertEqual(formatNumber(500), '500', 'formatNumber(500)');
assertEqual(formatNumber(1500), '1.5k', 'formatNumber(1500)');
assertEqual(formatNumber(15000), '1.5万', 'formatNumber(15000)');
assertEqual(getStatusLabel('published'), '已发布', 'getStatusLabel(published)');
assertEqual(getStatusColor('draft'), 'bg-gray-100 text-gray-500', 'getStatusColor(draft)');
assertEqual(getFileIcon('document'), '📄', 'getFileIcon(document)');
console.log('Unit-utils tests completed');
