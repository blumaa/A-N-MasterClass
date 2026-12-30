import preview from '#storybook/preview';
import { ListDetail } from '@/components/ListDetail/ListDetail';
import { PickOne } from '@/components/ListDetail/PaneNote';
import { LinkRow } from '@/components/ui/links';
import { ListGroup, Text } from '@/components/ui/mds';

const list = (
  <ListGroup aria-label="Steps">
    {['Hip knot', 'Chest knot', 'Column tie'].map((title, i) => (
      <LinkRow key={title} pane href={`/steps/${i + 1}`} title={title} />
    ))}
  </ListGroup>
);

const meta = preview.meta({
  title: 'Components/Layout/List and open item',
  component: ListDetail,
  tags: ['autodocs'],
  args: { label: 'Open step', back: { href: '/steps', name: 'Steps' }, itemsUnder: '/steps/', list, children: <Text>The open step, ready to edit.</Text> },
});
const at = (pathname: string) => ({ parameters: { nextjs: { appDirectory: true, navigation: { pathname } } } });

export const ItemOpen = meta.story(at('/steps/2'));
export const NothingOpen = meta.story({ args: { children: <PickOne what="a step" /> }, ...at('/steps') });
export const EmptyList = meta.story({ args: { single: true, list: <Text>No steps yet.</Text> }, ...at('/steps') });
