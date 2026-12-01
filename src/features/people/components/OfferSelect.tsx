'use client';
// Offer picker for adding or granting access. Empty first option: staff choose on purpose.
import { Select } from '@/components/ui/mds';
import type { Offer } from '@/lib/data/types';

export function OfferSelect({ offers }: { offers: readonly Offer[] }) {
  return (
    <Select name="offerId" defaultValue="" aria-label="Offer">
      <option value="">Choose an offer</option>
      {offers.map((o) => (
        <option key={o.id} value={o.id}>
          {o.title}
        </option>
      ))}
    </Select>
  );
}
