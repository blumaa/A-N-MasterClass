// Cards of programs the person has: cover, spelled-out progress, Continue. Go inside a ProductCardGrid.
import { ProductCard } from '@/components/ProductCard/ProductCard';
import { ProgressBar, Text } from '@/components/ui/mds';
import { ButtonLink } from '@/components/ui/links';
import type { LibraryItem } from '../api/library';
import { programHref, stepHref } from '../paths';
import { percent } from '../progress';

type Props = {
  items: LibraryItem[];
  imageSrc: (path: string) => string;
  headingLevel?: 2 | 3;
};

export function ProgramCards({ items, imageSrc, headingLevel = 2 }: Props) {
  return items.map(({ program, completed, total, continueStepId }) => {
    const pct = percent(completed, total);
    return (
      <ProductCard
        key={program.id}
        title={program.title}
        subtitle={program.subtitle}
        coverSrc={program.coverPath ? imageSrc(program.coverPath) : undefined}
        kind="Program"
        headingLevel={headingLevel}
      >
        <ProgressBar value={pct} label={`${program.title} progress`} valueText={`${completed} of ${total} steps complete`} />
        <Text variant="note" tone="muted">{`${completed} of ${total} steps · ${pct}%`}</Text>
        <div>
          <ButtonLink href={continueStepId ? stepHref(program.slug, continueStepId) : programHref(program.slug)}>
            {completed > 0 ? 'Continue' : 'Start'}
          </ButtonLink>
        </div>
      </ProductCard>
    );
  });
}
