// Studio > Programs: list + create (Kajabi: new programs start as draft).
import { DialogButton } from '@/components/Dialog/DialogButton';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { EmptyState, Field, Input, ListGroup } from '@/components/ui/mds';
import { LinkRow } from '@/components/ui/links';
import type { Product } from '@/lib/data/types';
import { studioProgramHref } from '../paths';
import { CommandForm } from './CommandForm';

export function NewProgram() {
  return (
    <DialogButton label="New program">
      <CommandForm fields={{ op: 'createProgram' }} submit="Create program">
        <Field label="Title" hint="It starts as a draft: only staff see it until you publish it.">
          <Input name="title" required />
        </Field>
      </CommandForm>
    </DialogButton>
  );
}

export function ProgramList({ programs }: { programs: Product[] }) {
  if (programs.length === 0) return <EmptyState title="No programs yet" description="A program holds lessons that members take in order." />;
  return (
    <ListGroup aria-label="Programs">
      {programs.map((p) => (
        <LinkRow
          key={p.id}
          title={p.title}
          description={p.subtitle ?? undefined}
          href={studioProgramHref(p.slug)}
          trailing={<PublishStatusBadge status={p.status} />}
        />
      ))}
    </ListGroup>
  );
}
