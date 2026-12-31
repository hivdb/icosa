import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

import sourceAlias from '../../source-alias.mjs';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Set ICOSA_USE_DIST to test the packages as they get published
    alias: process.env.ICOSA_USE_DIST ? [] : [sourceAlias]
  },
  server: {
    port: 3009
  }
});
