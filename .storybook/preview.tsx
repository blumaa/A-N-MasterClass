// Stands in for the root layout (src/app/layout.tsx): same styles in the same order, fonts, toasts.
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/nextjs-vite';
import '@mond-design-system/tokens/styles.css';
import '@mond-design-system/react/styles.css';
import '../src/tokens/brand.css';
import { Icons } from '../src/components/Icons/Icons';
import { Toasts } from '../src/components/Toasts/Toasts';
import { ThemeStyle } from '../src/features/branding/components/ThemeStyle';
import { spaceCss } from '../src/features/branding/theme';
import { fontVariables } from '../src/lib/fonts/nextFonts';
import { DEFAULT_LOOK, isLookId, LOOK_IDS, LOOKS } from '../src/tokens/looks';

document.documentElement.classList.add(...fontVariables.split(' '));

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  parameters: { nextjs: { appDirectory: true } },
  // Screens: each space wears its own look unless one is picked here.
  globalTypes: {
    look: {
      description: 'Look of the space',
      toolbar: { title: 'Look', icon: 'paintbrush', dynamicTitle: true, items: [{ value: '', title: 'Own look' }, ...LOOK_IDS.map((id) => ({ value: id, title: LOOKS[id].label }))] },
    },
  },
  initialGlobals: { look: '' },
  decorators: [
    // Component on its own: stands in for the space layout. Screens bring that layout themselves.
    (Story, { globals, parameters }) => {
      if (parameters.ownLook) return <Story />;
      const look = isLookId(globals.look) ? globals.look : DEFAULT_LOOK;
      return (
        <div data-look={look}>
          <ThemeStyle css={spaceCss({ look, colors: null, fontHeading: null, fontBody: null })} />
          <Story />
        </div>
      );
    },
    (Story) => (
      <Icons>
        <Toasts>
          <Story />
        </Toasts>
      </Icons>
    ),
  ],
});
