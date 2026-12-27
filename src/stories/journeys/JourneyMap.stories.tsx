import preview from '#storybook/preview';
import { JourneyMap as Map } from './map/JourneyMap';
import { JOURNEY_MAP } from './map/mapData';

const meta = preview.meta({
  title: 'Journeys/Journey map',
  component: Map,
  // Holds every screen as its own frame: each is checked for accessibility in its own story.
  parameters: { layout: 'fullscreen' as const, a11y: { test: 'off' }, controls: { disable: true } },
});

export const JourneyMap = meta.story({ args: { data: JOURNEY_MAP } });
