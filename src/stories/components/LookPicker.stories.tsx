import { useState } from 'react';
import preview from '#storybook/preview';
import { LookPicker } from '@/features/branding/components/LookPicker';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { DEFAULT_LOOK, type LookId } from '@/tokens/looks';

function Picker() {
  const [look, setLook] = useState<LookId>(DEFAULT_LOOK);
  return <LookPicker value={look} onChange={setLook} colors={DEFAULT_BRAND} fonts={{ fontHeading: null, fontBody: null }} />;
}

const meta = preview.meta({ title: 'Components/Studio/Look picker', component: Picker, tags: ['autodocs'] });

export const Default = meta.story({});
