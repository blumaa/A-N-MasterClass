import { defineMain } from '@storybook/nextjs-vite/node';
import { serverStubs } from './serverStubs';

// The app's settings in Storybook: sample data, platform on localhost, dev sign-in cookie, the real sign-in page.
const APP_ENV = { DATA_SOURCE: 'fake', SIGN_IN_PAGE: 'real', PLATFORM_HOST: 'localhost', NODE_ENV: 'development' };

export default defineMain({
  framework: '@storybook/nextjs-vite',
  stories: ['../src/**/*.stories.tsx'],
  storySorts: [{ method: 'alphabetical', order: ['Journeys', ['Journey map', '*'], 'Components'] }],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  core: { disableTelemetry: true },
  viteFinal: (config) => ({
    ...config,
    define: { ...config.define, 'process.env': JSON.stringify(APP_ENV) },
    plugins: [...(config.plugins ?? []), serverStubs()],
  }),
});
