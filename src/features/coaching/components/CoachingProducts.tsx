// Studio > Coaching > Products: list + create (same shape as Studio > Programs), and the one
// product editor: product fields, then how its sessions work.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ProductFields, type ImageSrc } from '@/components/ProductFields/ProductFields';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { Field, Heading, Input, Radio, Stack } from '@/components/ui/mds';
import { COACHING_KINDS, type CoachingKind, type CoachingProgram, type Product } from '@/lib/data/types';
import type { StudioCoaching } from '../api/studio';
import { durationLabel } from '../display';
import { studioCoachingProductHref } from '../paths';
import { CoachingForm } from './forms';
import { PresetSelect } from './PresetSelect';
import styles from './studio.module.css';

const KINDS: Record<CoachingKind, { label: string; hint: string }> = {
  one_on_one: { label: '1:1', hint: 'Clients book their own times from your availability.' },
  group: { label: 'Group', hint: 'You schedule sessions; everyone with access can join.' },
};

const LENGTHS = [15, 30, 45, 60, 90, 120];

const summary = (p: CoachingProgram): string =>
  [KINDS[p.kind].label, durationLabel(p.sessionMinutes), p.kind === 'one_on_one' ? `${p.sessionsIncluded} sessions` : '']
    .filter(Boolean)
    .join(' · ');

function NewCoachingProduct() {
  return (
    <DialogButton label="New coaching product">
      <CoachingForm fields={{ op: 'createProgram' }} submit="Create coaching product" done="Created">
        <Field label="Title" hint="You choose 1:1 or group, and the length, on the next page.">
          <Input name="title" required />
        </Field>
      </CoachingForm>
    </DialogButton>
  );
}

export function CoachingProducts({ products }: { products: StudioCoaching['products'] }) {
  const rows = products.map(({ product: p, program }) => ({
    href: studioCoachingProductHref(p.id),
    title: p.title,
    description: summary(program),
    trailing: <PublishStatusBadge status={p.status} />,
  }));
  const empty = { title: 'No coaching products yet', description: 'A coaching product is a set of 1:1 or group sessions that you sell.' };
  return <ListBrowser label="Search your coaching products" sections={[{ value: 'products', label: 'Coaching products', action: <NewCoachingProduct />, rows, empty }]} />;
}

type EditorProps = { product: Product; program: CoachingProgram; imageSrc: ImageSrc };

export function CoachingProductEditor({ product, program, imageSrc }: EditorProps) {
  return (
    <Stack gap="loose">
      <PageHeader
        title={product.title}
        level={2}
        badges={<PublishStatusBadge status={product.status} />}
      />
      <CoachingForm fields={{ op: 'updateProduct', productId: product.id }} submit="Save details">
        <ProductFields product={product} imageSrc={imageSrc} />
      </CoachingForm>
      <Stack gap="base">
        <Heading level={3} variant="subtitle">
          Sessions
        </Heading>
        <CoachingForm fields={{ op: 'saveProgram', productId: product.id }} submit="Save sessions">
          <fieldset className={styles.choices}>
            <legend>Type</legend>
            {COACHING_KINDS.map((k) => (
              <Radio key={k} name="kind" value={k} label={`${KINDS[k].label}: ${KINDS[k].hint}`} defaultChecked={program.kind === k} />
            ))}
          </fieldset>
          <PresetSelect name="sessionMinutes" label="Session length" value={program.sessionMinutes} presets={LENGTHS} format={durationLabel} />
          <Field label="Sessions included" hint="How many sessions a 1:1 client can book.">
            <Input type="number" name="sessionsIncluded" min={1} defaultValue={program.sessionsIncluded} required />
          </Field>
          <Field label="Join link" hint="Video call link added to every session, e.g. a Zoom room.">
            <Input type="url" name="location" placeholder="https://" defaultValue={program.location ?? ''} />
          </Field>
        </CoachingForm>
      </Stack>
    </Stack>
  );
}
