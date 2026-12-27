// Which organization a new space joins (G45).
import { Field, Select } from '@/components/ui/mds';
import type { OrganizationOption } from '../api/organizations';

export function OrganizationField({ organizations, value, label = 'Organization' }: { organizations: readonly OrganizationOption[]; value?: string; label?: string }) {
  return (
    <Field label={label} hint="Shares its front page, community and look.">
      <Select name="organizationId" required defaultValue={value ?? organizations[0]?.id}>
        {organizations.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
