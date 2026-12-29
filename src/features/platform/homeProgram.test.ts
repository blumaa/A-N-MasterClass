import { describe, expect, it } from 'vitest';
import { programToGoOn, type HomeProgram } from './homeProgram';

const p = (id: string, state: HomeProgram['state']) => ({ id, state }) as HomeProgram;

describe('programToGoOn', () => {
  it('started beats new beats finished; first of its kind wins', () => {
    expect(programToGoOn([p('a', 'finished'), p('b', 'new'), p('c', 'started'), p('d', 'started')])?.id).toBe('c');
    expect(programToGoOn([p('a', 'finished'), p('b', 'new')])?.id).toBe('b');
    expect(programToGoOn([p('a', 'finished')])?.id).toBe('a');
    expect(programToGoOn([])).toBeUndefined();
  });
});
