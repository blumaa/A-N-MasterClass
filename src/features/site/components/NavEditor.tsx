'use client';
// Header + footer links (G11). Rows post as `header.<row>.label|href`.
import { RowList } from '@/components/RowList/RowList';
import { Field, Input, Text } from '@/components/ui/mds';
import type { NavItem } from '@/lib/data/types';
import { SiteForm } from './SiteForm';

function Links({ prefix, title, items }: { prefix: 'header' | 'footer'; title: string; items: readonly NavItem[] }) {
  return (
    <RowList title={title} itemLabel={`${title} link`} items={items}>
      {(item, row) => (
        <>
          <Field label="Label">
            <Input name={`${prefix}.${row}.label`} defaultValue={item?.label ?? ''} />
          </Field>
          <Field label="Link" hint="A site path like /about, or a full https:// link.">
            <Input name={`${prefix}.${row}.href`} defaultValue={item?.href ?? ''} />
          </Field>
        </>
      )}
    </RowList>
  );
}

export function NavEditor({ header, footer, blogOn }: { header: readonly NavItem[]; footer: readonly NavItem[]; blogOn: boolean }) {
  return (
    <SiteForm fields={{ op: 'saveNav' }} submit="Save navigation">
      <Text tone="secondary">Legal pages are added to the footer automatically.</Text>
      {blogOn ? null : <Text tone="secondary">Your blog is off, so visitors do not see links to it.</Text>}
      <Links key={`header ${JSON.stringify(header)}`} prefix="header" title="Header" items={header} />
      <Links key={`footer ${JSON.stringify(footer)}`} prefix="footer" title="Footer" items={footer} />
    </SiteForm>
  );
}
