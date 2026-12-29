import preview from '#storybook/preview';
import { ProgramOutline } from '@/features/programs/components/ProgramOutline';
import type { Outline } from '@/features/programs/api/outline';
import { NOW, product } from './sample';

const open = { kind: 'open' } as const;
const outline: Outline = {
  program: product(),
  lessons: [
    {
      id: 'lesson-1',
      title: 'Before you start',
      description: null,
      status: 'published',
      access: open,
      completed: 1,
      steps: [
        { id: 'step-1', title: 'Welcome', status: 'published', done: true, access: open },
        { id: 'step-2', title: 'What you need', status: 'published', done: false, access: open },
      ],
    },
    {
      id: 'lesson-2',
      title: 'The first knot',
      description: null,
      status: 'published',
      access: { kind: 'locked', afterStepId: 'step-2' },
      completed: 0,
      steps: [{ id: 'step-3', title: 'Slowly', status: 'published', done: false, access: { kind: 'locked', afterStepId: 'step-2' } }],
    },
  ],
  completed: 1,
  total: 3,
  continueStepId: 'step-2',
  hasAccess: true,
  isEditor: false,
  certificateReady: false,
};

const meta = preview.meta({ title: 'Components/Content/Program outline', component: ProgramOutline, tags: ['autodocs'] });

export const Started = meta.story({ args: { outline, now: NOW } });
