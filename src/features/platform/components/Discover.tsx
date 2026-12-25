'use client';
// Discover Kinbaku (umbrella page): a row of spaces; the chosen one opens below with tabs Programs,
// Coaching, Clubs. Each tab: what you own (Open, signed in on the space) and what is for sale
// (Buy now, the space checkout). Every link goes to a space, so each opens in a new tab.
import { useState } from 'react';
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { FREE_LABEL } from '@/lib/commerce/recurring';
import { EmptyState, Heading, Stack, Tab, TabList, TabPanel, Tabs, Text } from '@/components/ui/mds';
import type { CatalogItem, CatalogKind, CatalogSpace } from '../api/catalog';
import styles from './Discover.module.css';

const TAB_LABELS: Record<CatalogKind, string> = { program: 'Programs', coaching: 'Coaching', club: 'Clubs' };
const FREE_ACTION: Record<CatalogKind, string> = { program: 'Get it free', coaching: 'Get it free', club: 'Join free' };

type Props = {
  spaces: CatalogSpace[];
  /** Signed out: link to sign in (shows what you own). Absent when signed in. */
  signInHref?: string;
};

const hostOf = (address: string) => new URL(address).host;
const initial = (name: string) => name.trim().charAt(0).toUpperCase();

export function Discover({ spaces, signInHref }: Props) {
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
      <SpacePanel key={space.slug} space={space} signInHref={signInHref} />
    </Stack>
  );
}

function SpacePanel({ space, signInHref }: { space: CatalogSpace; signInHref?: string }) {
  const [tab, setTab] = useState<string>(space.tabs[0]?.kind ?? '');
  return (
    <section id="discover-space" aria-labelledby="discover-space-name" className={styles.panel}>
      <div className={styles.panelHead}>
        <Heading level={2} id="discover-space-name">
          {space.name}
        </Heading>
        <AppLink href={space.siteHref} newTab>
          Visit site
        </AppLink>
      </div>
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
              <Stack gap="group">
                {t.owned.length > 0 ? <Items kind={t.kind} title="Yours" items={t.owned} /> : null}
                {t.available.length > 0 ? <Items kind={t.kind} title="Available" items={t.available} /> : null}
                {signInHref ? (
                  <Text variant="note" tone="muted">
                    Bought or joined something already? <AppLink href={signInHref}>Sign in</AppLink> to see it here.
                  </Text>
                ) : null}
              </Stack>
            </TabPanel>
          ))}
        </Tabs>
      )}
    </section>
  );
}

function Items({ kind, title, items }: { kind: CatalogKind; title: string; items: CatalogItem[] }) {
  const id = `discover-${title.toLowerCase()}`;
  return (
    <section aria-labelledby={id}>
      <Stack gap="base">
        <Heading level={3} id={id} variant="subtitle">
          {title}
        </Heading>
        <ProductCardGrid label={title}>
          {items.map((item) => (
            <ProductCard key={item.id} title={item.title} subtitle={item.subtitle} coverSrc={item.coverSrc ?? undefined} headingLevel={3}>
              <div className={styles.buy}>
                {item.price ? <Text className={styles.price}>{item.price}</Text> : null}
                <ButtonLink href={item.href} variant={item.price ? 'primary' : 'secondary'} newTab>
                  {item.price === null ? 'Open' : item.price === FREE_LABEL ? FREE_ACTION[kind] : 'Buy now'}
                </ButtonLink>
              </div>
            </ProductCard>
          ))}
        </ProductCardGrid>
      </Stack>
    </section>
  );
}
