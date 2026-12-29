import type {StorybookConfig} from '@storybook/react-vite';
import {mergeConfig} from 'vite';

import sourceAlias from '../../../source-alias.mjs';

const config: StorybookConfig = {
  stories: ['../../../packages/*/stories/*.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  framework: '@storybook/react-vite',
  core: {disableTelemetry: true},
  viteFinal: viteConfig => mergeConfig(viteConfig, {
    resolve: {alias: [sourceAlias]}
  })
};

export default config;
