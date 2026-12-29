import preview from '#storybook/preview';
import { ClaimLinkResult } from '@/components/ClaimLink/ClaimLink';

const meta = preview.meta({ title: 'Components/Links/Claim link', component: ClaimLinkResult, tags: ['autodocs'] });

export const Made = meta.story({ args: { state: { ok: true, message: 'Invited', claimUrl: 'https://example.com/claim/sample' } } });
export const Refused = meta.story({ args: { state: { message: 'This email is not valid.' } } });
