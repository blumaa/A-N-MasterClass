// React in the browser refuses async components. Here each one becomes a small component that runs
// it once and waits. Its own Suspense keeps the wait local: on retry React starts again from there
// with the same props object, so the same promise is found.
import { createElement, Suspense, use, type ElementType, type FunctionComponent, type ReactNode } from 'react';

type Props = Record<string, unknown>;
type AsyncComponent = (props: Props) => Promise<ReactNode>;

const running = new WeakMap<Props, Promise<ReactNode>>();
const wrapped = new WeakMap<AsyncComponent, FunctionComponent<Props>>();

const isAsync = (type: unknown): type is AsyncComponent => typeof type === 'function' && type.constructor.name === 'AsyncFunction';

function run(component: AsyncComponent, props: Props): Promise<ReactNode> {
  const known = running.get(props);
  if (known) return known;
  const started = component(props);
  running.set(props, started);
  return started;
}

function wrap(component: AsyncComponent): FunctionComponent<Props> {
  const known = wrapped.get(component);
  if (known) return known;
  const Wait = ({ of }: { of: Props }) => use(run(component, of));
  const Server: FunctionComponent<Props> = (props) => createElement(Suspense, null, createElement(Wait, { of: props }));
  Server.displayName = component.name;
  wrapped.set(component, Server);
  return Server;
}

/** Same component; an async one is made renderable in the browser. */
export const renderable = (type: ElementType): ElementType => (isAsync(type) ? (wrap(type) as ElementType) : type);
