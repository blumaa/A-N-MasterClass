import type { ElementType, Key } from 'react';
import * as real from 'react/jsx-dev-runtime';
import { renderable } from './serverComponent';

export const Fragment = real.Fragment;
export const jsxDEV = (type: ElementType, props: unknown, key: Key | undefined, isStatic: boolean, source?: real.JSXSource, self?: unknown) =>
  real.jsxDEV(renderable(type), props, key, isStatic, source, self);
