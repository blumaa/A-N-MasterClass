// Origin of the current request: the address the person is on.
import 'server-only';
import { headers } from 'next/headers';
import { headersOrigin } from './origin';

export const requestOrigin = async (): Promise<string> => headersOrigin(await headers());
