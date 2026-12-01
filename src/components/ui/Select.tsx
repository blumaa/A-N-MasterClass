'use client';
// MDS Select keyed on its defaultValue. React resets a form after its action, and a <select>
// ignores a changed defaultValue, so after a save it would show the old choice over refreshed
// data. A new defaultValue remounts it instead.
import { Select as MdsSelect } from '@mond-design-system/react';
import type { ComponentProps } from 'react';

export function Select(props: ComponentProps<typeof MdsSelect>) {
  return <MdsSelect key={String(props.defaultValue ?? '')} {...props} />;
}
