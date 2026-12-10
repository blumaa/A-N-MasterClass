'use client';
import { Badge } from '@/components/ui/mds';
import { accountStatusLabel, accountStatusTone, type AccountStatus } from '../accountStatus';

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return <Badge tone={accountStatusTone(status)}>{accountStatusLabel(status)}</Badge>;
}
