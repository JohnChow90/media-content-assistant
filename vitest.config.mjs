import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Look for tests under test/ and unit- tests under test/ directory
    include: ['test/**/*.test.js', 'test/**/*.spec.js'],
    environment: 'node',
  },
})
