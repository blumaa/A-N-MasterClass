// Two sample programs. Shibari 101: words from the sample data. First Tunes: made up.
import type { ComponentType } from 'react';
import { Fiddle, Rope } from './Look';

export type SampleProgram = {
  space: string;
  title: string;
  lead: string;
  price: number;
  intro: string;
  extra: string;
  lessons: { title: string; steps: string[] }[];
  Drawing: ComponentType;
};

export const SHIBARI: SampleProgram = {
  space: 'Alexander',
  title: 'Shibari 101',
  lead: 'Foundations, safety, first ties',
  price: 120,
  intro: 'Start with safety, then your first ties',
  extra: 'Replay of a live session',
  lessons: [
    { title: 'Welcome', steps: ['Introduction', 'Safety first'] },
    { title: 'Basics', steps: ['Single column tie', 'Double column tie'] },
    { title: 'Week two', steps: ['Putting it together'] },
    { title: 'Live session replay', steps: ['Replay'] },
  ],
  Drawing: Rope,
};

export const FIDDLE: SampleProgram = {
  space: 'Old-Time Fiddle',
  title: 'First Tunes',
  lead: 'Bow hold, rhythm, three tunes',
  price: 90,
  intro: 'Start with the bow, then your first tune',
  extra: 'Slow versions to play along',
  lessons: [
    { title: 'Getting ready', steps: ['Tuning', 'Holding the bow'] },
    { title: 'Rhythm', steps: ['Long and short bows', 'The shuffle'] },
    { title: 'Three tunes', steps: ['Tune one', 'Tune two', 'Tune three'] },
  ],
  Drawing: Fiddle,
};
