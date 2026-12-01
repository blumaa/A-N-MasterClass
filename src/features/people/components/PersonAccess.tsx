'use client';
// One person's access: products they hold (revoke each) and an offer to grant.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { DataTable, Heading, Stack } from '@/components/ui/mds';
import { peopleAction } from '../actions';
import type { AccessRow, PersonView } from '../api/people';
import { OfferSelect } from './OfferSelect';

const SOURCE: Record<AccessRow['source'], string> = { purchase: 'Purchase', manual: 'Added by staff', free: 'Free offer' };

export function PersonAccess({ person, locale }: { person: PersonView; locale: string }) {
  const date = (d: Date | null) => (d ? d.toLocaleDateString(locale) : '');
  return (
    <Stack gap="loose">
      <DataTable<AccessRow>
        label="Access"
        rows={person.access}
        rowKey={(a) => a.grantId}
        empty="No access yet."
        columns={[
          { key: 'product', header: 'Product', cell: (a) => a.productTitle, sortValue: (a) => a.productTitle },
          { key: 'source', header: 'From', cell: (a) => SOURCE[a.source] },
          { key: 'granted', header: 'Since', cell: (a) => date(a.grantedAt), sortValue: (a) => a.grantedAt.getTime() },
          { key: 'expires', header: 'Ends', cell: (a) => date(a.expiresAt) },
          {
            key: 'revoke',
            header: '',
            cell: (a) => (
              <ActionForm
                action={peopleAction}
                fields={{ op: 'revoke', profileId: person.profileId, grantId: a.grantId }}
                submit="Revoke"
                variant="ghost"
                confirm={{ title: `Revoke ${a.productTitle}?`, description: 'They lose access now. Payments are not refunded.' }}
                done="Access revoked."
              />
            ),
          },
        ]}
      />
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Grant an offer
        </Heading>
        <ActionForm action={peopleAction} fields={{ op: 'grant', profileId: person.profileId }} submit="Grant" inline done="Access granted.">
          <OfferSelect offers={person.offers} />
        </ActionForm>
      </Stack>
    </Stack>
  );
}
