import { expect, it } from 'vitest';
import { chunksOf, streamOf } from './webStream';

async function* two(onEnd: () => void) {
  try {
    yield new Uint8Array([1]);
    yield new Uint8Array([2]);
  } finally {
    onEnd();
  }
}

it('gives back every chunk in order', async () => {
  const got: number[] = [];
  for await (const c of chunksOf(streamOf(two(() => {})))) got.push(...c);
  expect(got).toEqual([1, 2]);
});

it('a reader that leaves early ends the source', async () => {
  let ended = false;
  for await (const c of chunksOf(streamOf(two(() => (ended = true))))) {
    expect(c).toEqual(new Uint8Array([1]));
    break;
  }
  expect(ended).toBe(true);
});

it('an error in the source reaches the reader', async () => {
  const broken = streamOf(
    (async function* () {
      yield new Uint8Array([1]);
      throw new Error('database gone');
    })(),
  );
  await expect(new Response(broken).arrayBuffer()).rejects.toThrow('database gone');
});
