// What would be lost when the page changes. Forms and uploads report here (useLeaveWarning), links ask here
// (SiteLink), LeaveQuestion puts the question on screen.

/** `keptUnder`: pages below this address keep the work alive (an upload in a list beside the open item). */
export type Loss = { keptUnder?: string };
export type Leaving = { href: string; scroll?: boolean };

const losses = new Set<Loss>();
let ask: ((leaving: Leaving) => void) | null = null;

/** Reports a possible loss; returns its end. */
export function holdBack(loss: Loss): () => void {
  losses.add(loss);
  return () => void losses.delete(loss);
}

/** Who puts the question on screen; returns its end. */
export function answerWith(question: (leaving: Leaving) => void): () => void {
  ask = question;
  return () => {
    if (ask === question) ask = null;
  };
}

/** True: something would be lost and the user is being asked, so the link must wait. */
export function askFirst(href: string, scroll?: boolean): boolean {
  const { pathname } = new URL(href, window.location.href);
  const lost = pathname !== window.location.pathname && [...losses].some(({ keptUnder }) => !keptUnder || !`${pathname}/`.startsWith(`${keptUnder}/`));
  if (!ask || !lost) return false;
  ask({ href, scroll });
  return true;
}
