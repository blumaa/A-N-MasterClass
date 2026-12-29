// Shared parts of Program and Home. Pick a look in the toolbar to see each one change.
import preview from '#storybook/preview';
import { Band, Hero, Row, Rows, Section } from '@/components/Look/Block';
import { Mosaic, Tile, TileAction, TileLink, TileNote, TileNumber, TilePicture, TileProgress, TileTitle } from '@/components/Look/Tile';
import { ButtonLink } from '@/components/ui/links';
import { PICTURE } from './sample';

function LookParts() {
  return (
    <div>
      <Hero title="Fiddle Basics" lead="First tunes by ear" picture={PICTURE}>
        <ButtonLink href="/start">Start</ButtonLink>
      </Hero>
      <Mosaic label="Tiles">
        <Tile size="big" tone="deep">
          <TilePicture src={null} />
          <TileTitle level={2}>Fiddle Basics</TileTitle>
          <TileProgress value={40} label="Fiddle Basics progress" valueText="2 of 5 steps complete" />
          <TileAction>
            <ButtonLink href="/step">Continue</ButtonLink>
          </TileAction>
        </Tile>
        <Tile size="wide" tone="clay">
          <TileNote>Next: Friday, 18:00</TileNote>
          <TileTitle level={2} href="/date">
            Tune night
          </TileTitle>
        </Tile>
        <Tile tone="light">
          <TileLink href="/messages">
            <TileNumber>1</TileNumber> new message
          </TileLink>
        </Tile>
        <Tile tone="soft">
          <TileLink href="/updates">
            <TileNumber>3</TileNumber> updates
          </TileLink>
        </Tile>
      </Mosaic>
      <Section title="Coming up">
        <Rows label="Coming up">
          <Row href="/a" title="Tune night">
            Friday, 18:00
          </Row>
          <Row href="/b" title="Bow clinic">
            Monday, 19:00
          </Row>
        </Rows>
      </Section>
      <Band title="Ready to start?" text="All steps, for as long as you like.">
        <ButtonLink href="/buy">Buy now</ButtonLink>
      </Band>
    </div>
  );
}

const meta = preview.meta({ title: 'Components/Content/Look parts', component: LookParts, tags: ['autodocs'] });

export const Tiles = meta.story({ globals: { look: 'tiles' } });
export const Calm = meta.story({ globals: { look: 'calm' } });
export const Personal = meta.story({ globals: { look: 'personal' } });
export const Stage = meta.story({ globals: { look: 'stage' } });
export const Poster = meta.story({ globals: { look: 'poster' } });
