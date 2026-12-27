import preview from '#storybook/preview';
import { QuizBlock } from '@/features/programs/components/QuizBlock';
import { NOW } from './sample';

const base = { passPercent: 80, programSlug: 'first-steps', stepId: 'step-1', partId: 'part-1' };
const questions = [
  {
    id: 'q1',
    partId: 'part-1',
    prompt: 'What do you agree on before you start?',
    position: 0,
    multiple: false,
    options: [
      { id: 'a', label: 'A word to stop' },
      { id: 'b', label: 'Nothing' },
    ],
  },
];

const meta = preview.meta({ title: 'Components/Content/Quiz', component: QuizBlock, tags: ['autodocs'] });

export const NotTaken = meta.story({ args: { ...base, quiz: { questions, latest: null } } });
export const Passed = meta.story({ args: { 
    ...base,
    quiz: { questions, latest: { id: 'try-1', programId: 'prod-1', partId: 'part-1', profileId: 'robin', score: 100, passed: true, correctQuestionIds: ['q1'], createdAt: NOW } },
   } });
