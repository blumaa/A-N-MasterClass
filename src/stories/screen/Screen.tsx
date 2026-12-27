// One real screen of the app: the page at `url` with its real layouts, on the sample data.
// Nothing is drawn by hand here, so a screen in Storybook is always the screen of the app.
import type { ComponentType, ReactNode } from 'react';
import { platformHost } from '@/config/platform';
import { routeHost } from '@/lib/tenancy/routeHost';
import { matchRoute } from './matchRoute';

type RouteProps = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string>> };
type Module = { default: ComponentType<RouteProps & { children?: ReactNode }> };

const modules = import.meta.glob<Module>(['/src/app/**/page.tsx', '/src/app/**/layout.tsx']);
const files = Object.keys(modules);

export type ScreenProps = {
  /** Address in the app, e.g. http://alexander.localhost/programs/shibari-101 */
  url: string;
  /** Sample person who looks at it; null = visitor. */
  as: string | null;
};

/** The page as one element, layouts around it. */
export async function loadScreen(url: string): Promise<ReactNode> {
  const { host, pathname, searchParams } = new URL(url);
  const route = await routeHost(host, pathname, platformHost(), async () => null);
  const match = 'rewrite' in route ? matchRoute(files, route.rewrite) : null;
  if (!match) throw new Error(`No page answers ${url}`);
  const load = async (file: string) => (await modules[file]!()).default;
  const [Page, ...Layouts] = await Promise.all([match.page, ...match.layouts].map(load));
  const props: RouteProps = { params: Promise.resolve(match.params), searchParams: Promise.resolve(Object.fromEntries(searchParams)) };
  return Layouts.reduceRight<ReactNode>((inner, Layout) => <Layout {...props}>{inner}</Layout>, Page ? <Page {...props} /> : null);
}
