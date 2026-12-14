// Join Discover Kinbaku free (G29): account for the hub community. Signed in: straight to it.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { communityIndexHref } from '@/features/community/paths';
import { JoinForm } from '@/features/platform/components/JoinForm';
import { sessionProfileId } from '@/lib/auth/session';
import { platformSignInFor } from '@/lib/platformPaths';

export const metadata: Metadata = { title: 'Join Discover Kinbaku' };

export default async function JoinPage() {
  if (await sessionProfileId()) redirect(communityIndexHref);
  return (
    <AuthPanel title="Join Discover Kinbaku" intro="Free. Read and post in the community channels with everyone.">
      <JoinForm signInHref={platformSignInFor(communityIndexHref)} />
    </AuthPanel>
  );
}
