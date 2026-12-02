// A number picked from presets in plain words ("1 hour", "None"). A stored value outside the
// presets stays selectable so saving never changes it silently.
import { Field, Select } from '@/components/ui/mds';
import { withCurrent } from '../display';

type Props = {
  name: string;
  label: string;
  value: number;
  presets: readonly number[];
  format: (n: number) => string;
  hint?: string;
};

export function PresetSelect({ name, label, value, presets, format, hint }: Props) {
  return (
    <Field label={label} hint={hint}>
      <Select name={name} defaultValue={String(value)}>
        {withCurrent(presets, value).map((n) => (
          <option key={n} value={n}>
            {format(n)}
          </option>
        ))}
      </Select>
    </Field>
  );
}
