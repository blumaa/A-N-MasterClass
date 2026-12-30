// Buttons Text, Video, Link: each opens its form in a dialog. Files are dropped instead (LibraryUpload).
import { DialogButton } from '@/components/Dialog/DialogButton';
import { RESOURCE_KIND_LABELS } from '@/lib/labels';
import { NewResourceForm, TYPED_KINDS } from './NewResourceForm';

/** `stepId`: what is made also lands in that step. */
export function TypedKindButtons({ stepId }: { stepId?: string }) {
  return TYPED_KINDS.map((kind) => (
    <DialogButton key={kind} label={RESOURCE_KIND_LABELS[kind]} title={`New ${RESOURCE_KIND_LABELS[kind].toLowerCase()}`} variant="secondary">
      <NewResourceForm kind={kind} stepId={stepId} />
    </DialogButton>
  ));
}
