// Stands in for the root layout (src/app/layout.tsx): same styles in the same order, fonts, toasts.
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/nextjs-vite';
import '@mond-design-system/tokens/styles.css';
import '@mond-design-system/react/styles.css';
import '../src/tokens/brand.css';
import { Icons } from '../src/components/Icons/Icons';
import { Toasts } from '../src/components/Toasts/Toasts';
import { fontVariables } from '../src/lib/fonts/nextFonts';

document.documentElement.classList.add(...fontVariables.split(' '));

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <Icons>
        <Toasts>
          <Story />
        </Toasts>
      </Icons>
    ),
  ],
});
