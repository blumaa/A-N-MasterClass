// Platform origin of the current request, whatever host it came in on (space, organization, platform).
import 'server-only';
import { headers } from 'next/headers';
import { platformHost } from '@/config/platform';
import { headersOrigin, platformOrigin } from './origin';

export const requestPlatformOrigin = async (): Promise<string> => platformOrigin(headersOrigin(await headers()), platformHost());
