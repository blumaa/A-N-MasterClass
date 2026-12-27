import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useLoadQueue } from './useLoadQueue';

it('starts four, then one more for each that is ready; keeps those out of view', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const { result, rerender } = renderHook((wanted: string[]) => useLoadQueue(wanted), { initialProps: ids });
  expect([...result.current.started]).toEqual(['a', 'b', 'c', 'd']);
  act(() => result.current.onReady('b'));
  expect([...result.current.started]).toEqual(['a', 'b', 'c', 'd', 'e']);
  rerender([]);
  act(() => result.current.onReady('a'));
  expect([...result.current.started]).toEqual(['a', 'b', 'c', 'd', 'e']);
});
