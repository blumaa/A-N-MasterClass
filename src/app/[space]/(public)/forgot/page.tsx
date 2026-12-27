// Forgot password. A platform admin makes the new sign-in link (People > person > Copy sign-in link).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Forgot password' };

export { ForgotPage as default } from '@/features/auth/components/ForgotPage';
