import type {StorybookConfig} from '@storybook/react-vite';
import {mergeConfig} from 'vite';

import sourceAlias from '../../../source-alias.mjs';

const config: StorybookConfig = {
  stories: ['../docs/*.mdx', '../../../packages/*/stories/*.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  framework: '@storybook/react-vite',
  core: {disableTelemetry: true},
  storySorts: [{
    order: [
      'Packages',
      'ui',
      'forms',
      'simple-table',
      'markdown',
      'genome-viewer',
      'protein-viewer',
      'mut-annot-viewer',
      'ngs2codfreq',
      'sierra-ui',
      'sierra-views',
      'asiface'
    ]
  }],
  viteFinal: viteConfig => mergeConfig(viteConfig, {
    resolve: {alias: [sourceAlias]}
  })
};

export default config;
