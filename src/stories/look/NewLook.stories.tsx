// Five looks to judge before any app screen changes. Not on the journey map: no new screens.
// Look and colours are separate: switch either in the Controls panel.
import preview from '#storybook/preview';
import { themeCss } from '@/features/branding/theme';
import { HomeLook } from './HomeLook';
import { type LookId, LOOKS } from './Look';
import { ProgramLook } from './ProgramLook';
import { FIDDLE, SHIBARI } from './programs';

const COLOURS = {
  warm: null,
  green: { accent: '#2f6b4f', 'accent-soft': '#dcebe2', page: '#f8faf6', card: '#ffffff', hairline: '#dde4da', mid: '#6f7a70', ink: '#1f2a24' },
  blue: { accent: '#2b5c8a', 'accent-soft': '#dbe7f2', page: '#f7f9fb', card: '#ffffff', hairline: '#dbe1e8', mid: '#6c7681', ink: '#1d2630' },
};
type Args = { look: LookId; colours: keyof typeof COLOURS; screen: 'program' | 'home' | 'fiddle' };

function Sample({ look, colours, screen }: Args) {
  return (
    <>
      <style>{themeCss({ colors: COLOURS[colours], fontHeading: null, fontBody: null }, 'space')}</style>
      {screen === 'home' ? <HomeLook look={look} /> : <ProgramLook look={look} program={screen === 'fiddle' ? FIDDLE : SHIBARI} />}
    </>
  );
}

const meta = preview.meta({
  title: 'Five looks (sample)',
  component: Sample,
  parameters: { layout: 'fullscreen' },
  args: { look: 'tiles', colours: 'warm', screen: 'program' },
  argTypes: {
    look: { control: 'inline-radio', options: LOOKS },
    colours: { control: 'inline-radio', options: Object.keys(COLOURS) },
    screen: { control: 'inline-radio', options: ['program', 'home', 'fiddle'] },
  },
});

export const Tiles = meta.story({ args: { look: 'tiles' } });
export const TilesFiddle = meta.story({ args: { look: 'tiles', screen: 'fiddle' } });
export const TilesHome = meta.story({ args: { look: 'tiles', screen: 'home' } });
export const Calm = meta.story({ args: { look: 'calm' } });
export const CalmHome = meta.story({ args: { look: 'calm', screen: 'home' } });
export const Personal = meta.story({ args: { look: 'personal' } });
export const PersonalHome = meta.story({ args: { look: 'personal', screen: 'home' } });
export const Stage = meta.story({ args: { look: 'stage' } });
export const StageHome = meta.story({ args: { look: 'stage', screen: 'home' } });
export const Poster = meta.story({ args: { look: 'poster' } });
export const PosterHome = meta.story({ args: { look: 'poster', screen: 'home' } });
