// Studio > Community in the hub space: the Discover community (G31: the only one; no create form).
import { LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, ListGroup } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { communityHref, studioCommunityHref } from '../paths';

const status = (c: Product) =>
  c.status === 'published' ? <Badge tone="success">Published</Badge> : <Badge tone="warning">Draft</Badge>;

export function CommunityList({ communities }: { communities: Product[] }) {
  if (communities.length === 0) return <EmptyState title="No community yet" />;
  return (
    <ListGroup>
      {communities.map((c) => (
        <LinkRow key={c.id} href={studioCommunityHref(c.id)} title={c.title} description={communityHref(c.slug)} trailing={status(c)} />
      ))}
    </ListGroup>
  );
}
