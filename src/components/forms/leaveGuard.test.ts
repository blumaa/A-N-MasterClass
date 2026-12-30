import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerWith, askFirst, holdBack } from './leaveGuard';

const undo: (() => void)[] = [];
afterEach(() => undo.splice(0).forEach((f) => f()));

describe('leaveGuard', () => {
  it('asks only while something would be lost', () => {
    const ask = vi.fn();
    undo.push(answerWith(ask));
    expect(askFirst('/other')).toBe(false);
    const release = holdBack({});
    expect(askFirst('/other', false)).toBe(true);
    expect(ask).toHaveBeenCalledWith({ href: '/other', scroll: false });
    release();
    expect(askFirst('/other')).toBe(false);
  });

  it('stays quiet for the page itself, and where the work lives on', () => {
    undo.push(answerWith(vi.fn()), holdBack({ keptUnder: '/studio/library' }));
    expect(askFirst('/studio/library/steps/1')).toBe(false);
    expect(askFirst('/studio/people')).toBe(true);
    undo.push(holdBack({}));
    expect(askFirst(`${window.location.pathname}#part`)).toBe(false);
    expect(askFirst('/studio/library/steps/1')).toBe(true);
  });

  it('nobody to ask: lets the link through', () => {
    undo.push(holdBack({}));
    expect(askFirst('/other')).toBe(false);
  });
});
