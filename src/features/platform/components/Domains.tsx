'use client';
// Web addresses of a space or an organization (G17), platform owner only.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { Badge, Field, Input, Select, Stack, Text } from '@/components/ui/mds';
import type { SpaceDomain } from '@/lib/data/types';
import { platformAction } from '../actions';
import styles from './Platform.module.css';

export function Domains({ slug, domains }: { slug: string; domains: SpaceDomain[] }) {
  return (
    <Stack gap="base">
      {domains.length === 0 ? (
        <Text tone="secondary">No domains attached.</Text>
      ) : (
        <ul className={styles.rows}>
          {domains.map((d) => (
            <li key={d.host} className={styles.rowItem} aria-label={d.host}>
              <div className={styles.listItem}>
                <span>{d.host}</span>
                {d.isPrimary ? <Badge tone="accent">Primary</Badge> : null}
              </div>
              <div className={styles.listItem}>
                {d.isPrimary ? null : (
                  <ActionForm action={platformAction} done="Primary domain changed" fields={{ op: 'makePrimary', slug, host: d.host }} submit="Make primary" variant="ghost" inline />
                )}
                <ActionForm
                  action={platformAction}
                  done="Domain removed"
                  fields={{ op: 'removeDomain', slug, host: d.host }}
                  submit="Remove"
                  variant="ghost"
                  confirm={{
                    title: `Remove ${d.host}?`,
                    description: d.isPrimary ? 'It is the primary address. Links to it stop working.' : 'Links to it stop working.',
                  }}
                  inline
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={platformAction} done="Domain added" fields={{ op: 'addDomain', slug }} submit="Add domain" inline>
        <Field label="Domain">
          <Input name="host" placeholder="courses.example.com" required />
        </Field>
        <Field label="Use as">
          <Select name="isPrimary" defaultValue={domains.length === 0 ? 'true' : 'false'}>
            <option value="true">Primary address</option>
            <option value="false">Extra address</option>
          </Select>
        </Field>
      </ActionForm>
      <details className={styles.help}>
        <summary>How to connect a domain</summary>
        <ol>
          <li>In Vercel, open the masterclass project, then Settings, then Domains, and add the domain.</li>
          <li>Set the DNS record Vercel shows at the domain&apos;s registrar. Wait until Vercel says Valid.</li>
          <li>Add the same domain here. The first one becomes the primary address.</li>
          <li>Quick test address with no DNS: add {slug}.vercel.app in Vercel, then here.</li>
        </ol>
      </details>
    </Stack>
  );
}
