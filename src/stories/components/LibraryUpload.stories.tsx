import preview from '#storybook/preview';
import { LibraryUpload } from '@/features/studio/components/LibraryUpload';

const meta = preview.meta({ title: 'Components/Studio/Library upload', component: LibraryUpload, tags: ['autodocs'] });

export const Default = meta.story({ args: {} });
