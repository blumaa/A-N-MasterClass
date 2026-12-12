// Open Studio on a space, signed in there (hand-off): a form post to the platform, which redirects.
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { openStudioAction } from '../actions';

export function OpenStudio({ slug, variant = 'primary' }: { slug: string; variant?: 'primary' | 'secondary' }) {
  return (
    <form action={openStudioAction}>
      <input type="hidden" name="slug" value={slug} />
      <SubmitButton variant={variant}>Open Studio</SubmitButton>
    </form>
  );
}
