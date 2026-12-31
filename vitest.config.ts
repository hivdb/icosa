import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

import sourceAlias from './source-alias.mjs';

const shim = (name: string) => (
  path.join(import.meta.dirname, 'tests/shims', name)
);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [sourceAlias]
  },
  test: {
    globals: true,
    include: [
      '{apps,packages}/*/tests/**/*.test.{ts,tsx}',
      'scripts/tests/*.test.mjs'
    ],
    environment: 'jsdom',
    testTimeout: 10000,
    alias: {
      // jsdom has neither WebGL nor a canvas
      'ngl': shim('ngl.ts'),
      'react-konva': shim('react-konva.tsx')
    },
    coverage: {
      provider: 'v8',
      include: ['{apps,packages}/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts'],
      thresholds: {lines: 90, branches: 90}
    }
  }
});
