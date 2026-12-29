'use client';
// Platform > one organization (G45): its spaces and its web address. Shared Studio opens signed in.
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { Stack, Text } from '@/components/ui/mds';
import { platformNewSpaceIn, platformOrganizationsHref } from '@/lib/platformPaths';
import type { OrganizationDetail as Detail } from '../api/organizations';
import { ClosingSection, type ClosingAction } from './ClosingSection';
import { Domains } from './Domains';
import { OpenStudio } from './OpenStudio';
import { Section } from './Section';
import { SpacesTable } from './SpacesTable';

export function OrganizationDetail({ detail: { space, address, domains, spaces, mailbox, closing }, closingAction }: { detail: Detail; closingAction: ClosingAction }) {
  return (
    <Stack gap="loose">
      <PageHeader
        title={space.name}
        crumbs={[{ label: 'Organizations', href: platformOrganizationsHref }]}
        actions={address ? <OpenStudio slug={space.slug} /> : null}
        description={
          address ? (
            <AppLink href={address} newTab>
              {new URL(address).host}
            </AppLink>
          ) : (
            'No web address yet. Connect a domain below.'
          )
        }
      />
      <Section title="Spaces" description="They share one front page, community and look. Each is run by its own admins.">
        <SpacesTable spaces={spaces} />
        {closing ? null : (
          <div>
            <ButtonLink href={platformNewSpaceIn(space.slug)}>New space</ButtonLink>
          </div>
        )}
      </Section>
      <Section title="Web address" description="Opens the front page, community and Home. The primary one is used in links.">
        <Domains slug={space.slug} domains={domains} />
      </Section>
      <Section title="Email" description="Set by its admins in the shared Studio, under Email.">
        <Text>{mailbox ? `Sends from ${mailbox}` : 'No mailbox yet. Nobody can join and no space can be published until there is one.'}</Text>
      </Section>
      <ClosingSection slug={space.slug} closing={closing} mailbox={mailbox !== null} action={closingAction} />
    </Stack>
  );
}
