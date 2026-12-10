'use client';
// One-time sign-in link to hand over by hand (no email provider yet): read-only field + Copy button.
import { useState } from 'react';
import { Button, Field, Icon, Input, Stack, Text } from '@/components/ui/mds';
import styles from './CopyLink.module.css';

export function CopyLink({ url, label = 'Sign-in link' }: { url: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };
  return (
    <Stack gap="tight">
      <div className={styles.row}>
        <Field label={label}>
          <Input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
        </Field>
        <Button type="button" variant="secondary" onClick={copy}>
          <Icon name="copy" />
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <Text variant="note" tone="secondary">
        Send it to them yourself. It works once, for 10 days.
      </Text>
    </Stack>
  );
}
