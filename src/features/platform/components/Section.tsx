'use client';
// A titled block of a platform detail page.
import type { ReactNode } from 'react';
import { Card, CardBody, Heading, Stack, Text } from '@/components/ui/mds';

export function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <Card as="section" aria-label={title}>
      <CardBody>
        <Stack gap="base">
          <Stack gap="tight">
            <Heading level={2} variant="subtitle">
              {title}
            </Heading>
            {description ? (
              <Text variant="note" tone="secondary">
                {description}
              </Text>
            ) : null}
          </Stack>
          {children}
        </Stack>
      </CardBody>
    </Card>
  );
}
