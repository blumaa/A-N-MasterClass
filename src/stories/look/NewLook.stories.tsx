// Two sample screens to judge the new look before any app screen changes. Not on the journey map: no new screens.
import preview from '#storybook/preview';
import { themeCss } from '@/features/branding/theme';
import { HomeLook } from './HomeLook';
import { ProgramLook } from './ProgramLook';

const GREEN = { accent: '#2f6b4f', 'accent-soft': '#dcebe2', page: '#f8faf6', card: '#ffffff', hairline: '#dde4da', mid: '#6f7a70', ink: '#1f2a24' };

const meta = preview.meta({ title: 'New look (sample)', parameters: { layout: 'fullscreen' } });

export const Program = meta.story({ render: () => <ProgramLook /> });
export const Home = meta.story({ render: () => <HomeLook /> });
/** Same page, another organization's colours. */
export const ProgramInGreen = meta.story({
  render: () => (
    <>
      <style>{themeCss({ colors: GREEN, fontHeading: null, fontBody: null }, 'space')}</style>
      <ProgramLook />
    </>
  ),
});
