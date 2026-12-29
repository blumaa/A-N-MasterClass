// Head of a step's or lesson's own page: where it is, publish state, publish, details.
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import type { Step } from '@/lib/data/types';
import { itemFields, type BuiltType } from '../itemFields';
import { CommandForm } from './CommandForm';
import { ItemMenu } from './ItemMenu';

type Props = { type: BuiltType; item: Step; crumbs: { label: string; href: string }[]; /** Before the publish button. */ actions?: ReactNode };

export function ItemHead({ type, item, crumbs, actions }: Props) {
  return (
    <PageHeader
      title={item.title}
      crumbs={crumbs}
      description={item.description || undefined}
      badges={<PublishStatusBadge status={item.status} />}
      actions={
        <>
          {actions}
          {item.status === 'draft' ? (
            <CommandForm inline variant="primary" fields={{ ...itemFields(type, item.id), status: 'published' }} submit="Publish" done="Published" />
          ) : null}
          <ItemMenu type={type} item={item} />
        </>
      }
    />
  );
}
