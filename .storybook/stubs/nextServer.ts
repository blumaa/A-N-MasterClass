import { unavailable } from './unavailable';

/** Nothing is rendered ahead of time here. */
export const connection = async (): Promise<void> => {};
/** Work after the response: runs at once. */
export const after = (work: () => unknown): void => void work();
export const NextResponse = { json: unavailable('NextResponse'), redirect: unavailable('NextResponse') };
