// One Studio area as list + open item (G61): head over both, gone on narrow screens while an item is open.
import type { ReactNode } from 'react';
import { Stack } from '@/components/ui/mds';
import { BehindItem, ListDetail } from './ListDetail';

type Props = {
  /** Page head: title, tabs, notices. */
  head: ReactNode;
  /** Name of the pane for screen readers: "Open offer". */
  label: string;
  /** Page of the list alone. */
  back: { href: string; name: string };
  /** Address start of every item page, with the last slash. Default: right under the list. */
  itemsUnder?: string;
  /** Nothing made yet: the list has the full width. */
  empty: boolean;
  list: ReactNode;
  children: ReactNode;
};

export function ListArea({ head, label, back, itemsUnder = `${back.href}/`, empty, list, children }: Props) {
  return (
    <Stack gap="loose">
      <BehindItem itemsUnder={itemsUnder}>{head}</BehindItem>
      <ListDetail label={label} back={back} itemsUnder={itemsUnder} single={empty} list={list}>
        {children}
      </ListDetail>
    </Stack>
  );
}
