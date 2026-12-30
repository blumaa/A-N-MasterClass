// One section of a page as a row: what it is, how it starts, edit in a dialog, the rest in the menu (G11).
import { ActionMenu } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { Badge, ListItem } from '@/components/ui/mds';
import type { ImageUrls } from '@/lib/site/sectionImages';
import { SECTION_SPECS, type SectionChoices, type SiteSection } from '@/lib/site/sections';
import { editSiteAction } from '../actions';
import { sectionSummary } from '../sectionSummary';
import { SectionFields } from './SectionFields';
import { SiteForm } from './SiteForm';

type Props = {
  pageId: string;
  section: SiteSection;
  choices: SectionChoices;
  /** Stored image path -> public URL, for previews. */
  images?: ImageUrls;
  first: boolean;
  last: boolean;
};

const NO_IMAGES: ImageUrls = {};

export function SectionEditor({ pageId, section, choices, images = NO_IMAGES, first, last }: Props) {
  const { label } = SECTION_SPECS[section.kind];
  const ref = { pageId, sectionId: section.id };
  return (
    <ListItem
      title={label}
      description={sectionSummary(section, choices) ?? 'Empty. Edit it to add text.'}
      trailing={section.hidden ? <Badge tone="warning">Hidden</Badge> : undefined}
      actions={
        <>
          <MoveButtons form={SiteForm} fields={{ op: 'moveSection', ...ref }} first={first} last={last} />
          <DialogButton label={`Edit ${label}`} title={label} icon="edit">
            <SiteForm fields={{ op: 'updateSection', ...ref }} submit="Save section">
              <SectionFields section={section} choices={choices} images={images} />
            </SiteForm>
          </DialogButton>
          <ActionMenu
            label={`More for ${label}`}
            action={editSiteAction}
            items={[
              section.hidden
                ? { label: 'Show', fields: { op: 'toggleSection', ...ref }, done: 'Section shown' }
                : { label: 'Hide', fields: { op: 'toggleSection', ...ref }, done: 'Section hidden' },
              { label: 'Duplicate', fields: { op: 'duplicateSection', ...ref }, done: 'Section duplicated' },
              { label: 'Remove', fields: { op: 'removeSection', ...ref }, confirm: { title: 'Remove this section?' }, done: 'Section removed' },
            ]}
          />
        </>
      }
    />
  );
}
