// Studio > one program > Colours: override the space colours on this program's pages.
import type { Metadata } from 'next';
import { Stack, Text } from '@/components/ui/mds';
import { saveProgramThemeAction } from '@/features/branding/actions';
import { spaceTheme } from '@/features/branding/api/branding';
import { BrandingEditor } from '@/features/branding/components/BrandingEditor';
import { getRepo } from '@/lib/data/getRepo';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { loadStudioProgram } from '../loadStudioProgram';

export const metadata: Metadata = { title: 'Program colours' };

export default async function StudioProgramColoursPage({ params }: PageProps<'/[space]/studio/programs/[program]/colours'>) {
  const { space, program: slug } = await params;
  const { viewer, program } = await loadStudioProgram(space, slug);
  const theme = await spaceTheme(getRepo(), viewer.space.id);
  return (
    <Stack gap="base">
      <Text tone="secondary">Override the space colours on this program&apos;s pages only.</Text>
      <BrandingEditor
        action={saveProgramThemeAction}
        look={theme.look}
        colors={program.themeOverride ?? theme.colors ?? DEFAULT_BRAND}
        productId={program.id}
      />
    </Stack>
  );
}
