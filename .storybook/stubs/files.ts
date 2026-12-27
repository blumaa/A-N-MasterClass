import { unavailable } from './unavailable';

export const readFile = unavailable('readFile');
const path = { join: (...parts: string[]): string => parts.join('/') };
export default path;
