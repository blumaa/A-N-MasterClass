// One person on an address that a space and its organization share (G55): a viewer in each. Everywhere else: one.
import 'server-only';
import type { Repo } from '@/lib/data/repo';
import { isOrganizationPage } from '@/lib/tenancy/organizationPages';
import { sharedAddress } from '@/lib/tenancy/sharedAddress';
import { claimAccount } from './claimAccount';
import { currentOrganization, currentViewer } from './currentViewer';
import { landing } from './landing';
import type { Viewer } from './viewer';

/** First: whose name, look and menu the address has (the space). Second, only when shared: the organization. */
export type SiteViewers = readonly [site: Viewer, organization?: Viewer];

export async function siteViewers(viewer: Viewer): Promise<SiteViewers> {
  const shared = await sharedAddress();
  if (!shared) return [viewer];
  const [space, organization] = await Promise.all([currentViewer(shared.space), currentViewer(shared.organization)]);
  if (!space || !organization) throw new Error(`shared address without ${shared.space} or ${shared.organization}`);
  return [space, organization];
}

export const siteViewer = async (viewer: Viewer): Promise<Viewer> => (await siteViewers(viewer))[0];

/** landing on this address: when shared, only the organization's pages ask for a name. */
export async function siteLanding(repo: Repo, viewer: Viewer, profileId: string, next: string): Promise<string> {
  if (!(await sharedAddress())) return landing(repo, viewer.space, profileId, next);
  const { pathname } = new URL(next, 'http://site');
  return isOrganizationPage(pathname) ? landing(repo, await currentOrganization(viewer.space), profileId, next) : next;
}

/** Sign-in link opened here: made for this site, or for the other one on the same address. */
export async function claimHere(repo: Repo, viewer: Viewer, token: string, now: Date): Promise<string | null> {
  for (const at of await siteViewers(viewer)) {
    const profileId = at && (await claimAccount(repo, at.space.id, token, now));
    if (profileId) return profileId;
  }
  return null;
}
