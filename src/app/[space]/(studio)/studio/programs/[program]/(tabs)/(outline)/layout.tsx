// Studio > one program > Outline: lessons and steps on the left, the open step on the right (G58).
import { notFound } from 'next/navigation';
import { ListDetail } from '@/components/ListDetail/ListDetail';
import { curriculum } from '@/features/studio/api/curriculum';
import { CurriculumEditor } from '@/features/studio/components/CurriculumEditor';
import { studioProgramHref, studioProgramStepsHref } from '@/features/studio/paths';
import { getRepo } from '@/lib/data/getRepo';
import { loadStudioProgram } from '../loadStudioProgram';

export default async function StudioOutlineLayout({ params, children }: LayoutProps<'/[space]/studio/programs/[program]'>) {
  const { space, program: slug } = await params;
  const { viewer, program } = await loadStudioProgram(space, slug);
  const data = await curriculum(getRepo(), viewer, slug);
  if (!data) notFound();
  return (
    <ListDetail
      label="Open step"
      back={{ href: studioProgramHref(slug), name: program.title }}
      itemsUnder={studioProgramStepsHref(slug)}
      single={data.lessons.length === 0}
      list={<CurriculumEditor curriculum={data} />}
    >
      {children}
    </ListDetail>
  );
}
