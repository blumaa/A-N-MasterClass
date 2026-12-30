// Head of one program in the Studio, over its tabs: Outline, Settings, Colours.
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { ButtonLink } from '@/components/ui/links';
import { Stack } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { studioHref, studioProgramColoursHref, studioProgramHref, studioProgramSettingsHref } from '../paths';
import { CommandForm } from './CommandForm';

export function ProgramHead({ program, previewHref }: { program: Product; previewHref: string }) {
  return (
    <Stack gap="base">
      <PageHeader
        title={program.title}
        crumbs={[{ label: 'Programs', href: studioHref }]}
        badges={<PublishStatusBadge status={program.status} />}
        actions={
          <>
            <ButtonLink href={previewHref} variant="secondary" size="sm">
              Preview as student
            </ButtonLink>
            {program.status === 'draft' ? (
              <CommandForm
                inline
                variant="primary"
                fields={{ op: 'updateProgram', programId: program.id, status: 'published' }}
                submit="Publish program"
                done="Published"
              />
            ) : null}
          </>
        }
      />
      <SectionTabs
        label="Program"
        tabs={[
          { href: studioProgramHref(program.slug), label: 'Outline' },
          { href: studioProgramSettingsHref(program.slug), label: 'Settings' },
          { href: studioProgramColoursHref(program.slug), label: 'Colours' },
        ]}
      />
    </Stack>
  );
}
