// Head of an open step or lesson, in the pane beside its list: name, publish state, publish, details.
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import type { Step } from '@/lib/data/types';
import { itemFields, type BuiltType } from '../itemFields';
import { CommandForm } from './CommandForm';
import { ItemMenu } from './ItemMenu';

type Props = { type: BuiltType; item: Step; /** Before the publish button. */ actions?: ReactNode };

export function ItemHead({ type, item, actions }: Props) {
  return (
    <PageHeader
      title={item.title}
      level={2}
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
