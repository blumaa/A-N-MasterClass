// The app runs on a server, Storybook in the browser. Server-only modules get a small stand-in,
// enough for the sample data; anything that would need the real one throws. JSX of the app goes
// through ./jsx, which makes async (server) components renderable.
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const APP = here('../src/');

const STUBS: Record<string, string> = {
  'server-only': here('./stubs/serverOnly.ts'),
  'next/server': here('./stubs/nextServer.ts'),
  'node:crypto': here('./stubs/crypto.ts'),
  'node:fs/promises': here('./stubs/files.ts'),
  'node:path': here('./stubs/files.ts'),
  nodemailer: here('./stubs/mail.ts'),
  'web-push': here('./stubs/push.ts'),
};

// App files name their own JSX source. Intercepting `react/jsx-runtime` works in a build only:
// in dev, Vite resolves React before any plugin is asked.
const JSX = '#app-jsx';
STUBS[`${JSX}/jsx-runtime`] = here('./jsx/runtime.ts');
STUBS[`${JSX}/jsx-dev-runtime`] = here('./jsx/devRuntime.ts');

export function serverStubs(): Plugin {
  return {
    name: 'server-stubs',
    enforce: 'pre',
    resolveId: (id) => STUBS[id] ?? null,
    transform: {
      order: 'pre', // ahead of Next's compiler, which turns the JSX into calls
      // Same line, so error positions stay right.
      handler: (code, id) => (id.startsWith(APP) && /\.tsx($|\?)/.test(id) ? { code: `/** @jsxImportSource ${JSX} */ ${code}`, map: null } : null),
    },
  };
}
