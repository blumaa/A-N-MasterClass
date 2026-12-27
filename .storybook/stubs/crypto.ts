import { unavailable } from './unavailable';

export const randomUUID = (): string => globalThis.crypto.randomUUID();
export const createHash = unavailable('createHash');
export const createHmac = unavailable('createHmac');
export const randomBytes = unavailable('randomBytes');
export const timingSafeEqual = unavailable('timingSafeEqual');
