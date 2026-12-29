'use client';
// Front page of an organization: a row of spaces; the chosen one opens below with tabs Programs,
// Coaching, Clubs. Same for everyone (G35): what you have is on Home. A card opens the item's page.
import { useState } from 'react';
import { AppLink } from '@/components/ui/links';
import { EmptyState, Heading, Stack, Tab, TabList, TabPanel, Tabs, Text } from '@/components/ui/mds';
import type { CatalogKind, CatalogSpace } from '../api/catalog';
import { CatalogCards } from './CatalogCards';
import styles from './Discover.module.css';

const TAB_LABELS: Record<CatalogKind, string> = { program: 'Programs', coaching: 'Coaching', club: 'Clubs' };

type Props = { spaces: CatalogSpace[] };

const hostOf = (address: string) => new URL(address).host;
const initial = (name: string) => name.trim().charAt(0).toUpperCase();

export function Discover({ spaces }: Props) {
  const [slug, setSlug] = useState(spaces[0]?.slug);
  const space = spaces.find((s) => s.slug === slug) ?? spaces[0];
  if (!space) return <EmptyState title="No spaces yet" description="Spaces show up here once they open." />;
  return (
    <Stack gap="section">
      <div role="group" aria-label="Spaces" className={styles.spaces}>
        {spaces.map((s) => (
          <button
            key={s.slug}
            type="button"
            className={styles.space}
            aria-pressed={s.slug === space.slug}
            aria-controls="discover-space"
            onClick={() => setSlug(s.slug)}
          >
            <span className={styles.mark} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- logo from the public site bucket, any size */}
              {s.logoSrc ? <img src={s.logoSrc} alt="" className={styles.logo} /> : initial(s.name)}
            </span>
            <span className={styles.spaceText}>
              <span className={styles.spaceName}>{s.name}</span>
              <span className={styles.spaceHost}>{hostOf(s.address)}</span>
            </span>
          </button>
        ))}
      </div>
      <SpacePanel key={space.slug} space={space} />
    </Stack>
  );
}

function SpacePanel({ space }: { space: CatalogSpace }) {
  const [tab, setTab] = useState<string>(space.tabs[0]?.kind ?? '');
  return (
    <section id="discover-space" aria-labelledby="discover-space-name" className={styles.panel}>
      <div className={styles.panelHead}>
        <Heading level={2} id="discover-space-name">
          {space.name}
        </Heading>
        <AppLink href={space.siteHref}>Open space page</AppLink>
      </div>
      {space.text ? <Text>{space.text}</Text> : null}
      {space.tabs.length === 0 ? (
        <Text tone="muted">Nothing here yet.</Text>
      ) : (
        <Tabs value={tab} onChange={setTab}>
          <TabList label={`${space.name} areas`}>
            {space.tabs.map((t) => (
              <Tab key={t.kind} value={t.kind}>
                {TAB_LABELS[t.kind]}
              </Tab>
            ))}
          </TabList>
          {space.tabs.map((t) => (
            <TabPanel key={t.kind} value={t.kind} className={styles.tabPanel}>
              <CatalogCards label={TAB_LABELS[t.kind]} items={t.items} />
            </TabPanel>
          ))}
        </Tabs>
      )}
    </section>
  );
}
