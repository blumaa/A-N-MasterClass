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
  /** Home shows programs of several spaces: name the space, and link through the hand-off. */
  subtitle?: string;
  linkTo?: (path: string) => string;
};

export function ProgramCards({ items, imageSrc, headingLevel = 2, subtitle, linkTo = (path) => path }: Props) {
  return items.map(({ program, completed, total, continueStepId }) => {
    const pct = percent(completed, total);
    return (
      <ProductCard
        key={program.id}
        title={program.title}
        subtitle={subtitle ?? program.subtitle}
        coverSrc={program.coverPath ? imageSrc(program.coverPath) : undefined}
        kind="Program"
        headingLevel={headingLevel}
      >
        <ProgressBar value={pct} label={`${program.title} progress`} valueText={`${completed} of ${total} lessons complete`} />
        <Text variant="note" tone="muted">{`${completed} of ${total} lessons · ${pct}%`}</Text>
        <div>
          <ButtonLink href={linkTo(continueStepId ? stepHref(program.slug, continueStepId) : programHref(program.slug))}>
            {completed > 0 ? 'Continue' : 'Start'}
          </ButtonLink>
        </div>
      </ProductCard>
    );
  });
}
