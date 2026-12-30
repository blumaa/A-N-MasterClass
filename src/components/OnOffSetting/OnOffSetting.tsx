// One setting of a space that is on or off: name, state, what it means, one button to change it.
// The button posts `op` with `on` = the new state.
import type { ReactNode } from 'react';
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { Badge, Heading, Inline, Stack, Text } from '@/components/ui/mds';

type Props = {
  title: string;
  on: boolean;
  description: string;
  action: FormAction;
  op: string;
  /** Link beside the button. */
  link?: ReactNode;
};

export function OnOffSetting({ title, on, description, action, op, link }: Props) {
  return (
    <Stack gap="tight">
      <Inline gap="tight" wrap>
        <Heading level={2} variant="subtitle">
          {title}
        </Heading>
        <Badge tone={on ? 'success' : 'neutral'}>{on ? 'On' : 'Off'}</Badge>
      </Inline>
      <Text tone="muted">{description}</Text>
      <Inline gap="tight" wrap>
        <ActionForm inline action={action} fields={{ op, on: String(!on) }} submit={on ? 'Turn off' : 'Turn on'} done="Saved" />
        {link}
      </Inline>
    </Stack>
  );
}
