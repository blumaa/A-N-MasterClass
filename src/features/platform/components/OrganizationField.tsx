// Which organization a new space joins (G45).
import { Field, Select } from '@/components/ui/mds';
import type { OrganizationOption } from '../api/organizations';

export function OrganizationField({ organizations }: { organizations: readonly OrganizationOption[] }) {
  return (
    <Field label="Organization" hint="Shares its front page, community and look.">
      <Select name="organizationId" required defaultValue={organizations[0]?.id}>
        {organizations.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
