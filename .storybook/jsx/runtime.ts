import type { ElementType, Key } from 'react';
import * as real from 'react/jsx-runtime';
import { renderable } from './serverComponent';

export const Fragment = real.Fragment;
export const jsx = (type: ElementType, props: unknown, key?: Key) => real.jsx(renderable(type), props, key);
export const jsxs = (type: ElementType, props: unknown, key?: Key) => real.jsxs(renderable(type), props, key);
