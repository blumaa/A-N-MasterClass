// Serves the built Storybook as plain files. Missing file = 404, not the index page.
import { defineConfig } from 'vite';

export default defineConfig({ appType: 'mpa', root: process.cwd(), build: { outDir: 'storybook-static' } });
