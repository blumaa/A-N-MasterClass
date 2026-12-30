import { describe, expect, it } from 'vitest';
import { openingNote } from './openingNote';

const none = { unlockAfterStepId: null, unlockQuizPartId: null, releaseAfterDays: null, releaseAt: null };
const names = { steps: new Map([['s1', 'Safety']]), quizzes: new Map([['q1', 'Safety: Quiz']]) };

describe('openingNote', () => {
  it('says nothing for a lesson that is open from the start', () => {
    expect(openingNote(none, names)).toBeNull();
    expect(openingNote({ ...none, releaseAfterDays: 0 }, names)).toBeNull();
  });

  it('names each rule', () => {
    expect(openingNote({ ...none, unlockAfterStepId: 's1' }, names)).toBe('Opens after "Safety" is complete');
    expect(openingNote({ ...none, unlockQuizPartId: 'q1', releaseAfterDays: 1 }, names)).toBe(
      'Opens after the quiz "Safety: Quiz" is passed, 1 day after joining',
    );
    expect(openingNote({ ...none, releaseAt: new Date('2027-01-05T00:00:00Z') }, names)).toMatch(/^Opens on .*2027/);
  });

  it('still says it is locked when the step is out of reach', () => {
    expect(openingNote({ ...none, unlockAfterStepId: 'gone' }, names)).toBe('Opens after another step is complete');
  });
});
