import preview from '#storybook/preview';
import { FileUpload } from '@/components/FileUpload/FileUpload';

const meta = preview.meta({ title: 'Components/Forms/File upload', component: FileUpload, tags: ['autodocs'] });

export const Empty = meta.story({ args: { kind: 'document', label: 'Document', pathName: 'path', sizeName: 'size' } });
export const WithFile = meta.story({ args: { kind: 'document', label: 'Document', pathName: 'path', sizeName: 'size', current: { path: 'space/practice-sheet.pdf', bytes: 248_000 } } });
