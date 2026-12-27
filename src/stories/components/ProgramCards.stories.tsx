import preview from '#storybook/preview';
import { ProgramCards } from '@/features/programs/components/ProgramCards';
import { imageSrc, product } from './sample';

const meta = preview.meta({ title: 'Components/Content/Program cards', component: ProgramCards, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    imageSrc,
    items: [
      { program: product(), completed: 2, total: 4, continueStepId: 'step-3', hasAccess: true },
      { program: product({ id: 'prod-2', slug: 'floor-work', title: 'Floor work' }), completed: 0, total: 6, continueStepId: null, hasAccess: false },
    ],
   } });
