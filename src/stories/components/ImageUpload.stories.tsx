import preview from '#storybook/preview';
import { ImageUpload } from '@/components/ImageUpload/ImageUpload';

const meta = preview.meta({ title: 'Components/Forms/Image upload', component: ImageUpload, tags: ['autodocs'] });

export const Empty = meta.story({ args: { name: 'cover', label: 'Cover image' } });
