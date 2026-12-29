'use client';
// Brand colours (+ look and fonts for a space) with a live preview and the contrast proof.
// The same check runs again in the DAL on save; here it only gives instant feedback.
import { useFormAction } from '@/components/forms/useFormAction';
import { useState, type CSSProperties } from 'react';
import { Button, Card, CardBody, Field, Heading, Input, Select, Stack, Text, useToast } from '@/components/ui/mds';
import { FONT_IDS, fontLabel, type FontId } from '@/lib/fonts/catalog';
import { BRAND_INPUTS, type BrandInput } from '@/tokens/brandInputs';
import type { LookId } from '@/tokens/looks';
import type { BrandColors } from '@/tokens/resolveBrand';
import type { BrandingState } from '../actions';
import { contrastFailures, readableColors } from '../contrast';
import { colorField } from '../formInput';
import { BRAND_LABELS, failureColours } from '../labels';
import { previewVars } from '../preview';
import { LookPicker } from './LookPicker';
import styles from './BrandingEditor.module.css';

type Fonts = { heading: FontId | null; body: FontId | null };

type Props = {
  action: (prev: BrandingState, form: FormData) => Promise<BrandingState>;
  /** The space's look. Text must stay readable in it. */
  look: LookId;
  colors: BrandColors;
  /** Space branding edits look and fonts; a program override (productId) edits colours only. */
  fonts?: Fonts;
  productId?: string;
};

function FontSelect({ label, name, value, onChange }: { label: string; name: string; value: FontId | null; onChange: (v: FontId | null) => void }) {
  return (
    <Field label={label}>
      <Select name={name} value={value ?? ''} onChange={(e) => onChange((e.target.value || null) as FontId | null)}>
        <option value="">From the look</option>
        {FONT_IDS.map((id) => (
          <option key={id} value={id}>
            {fontLabel(id)}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** Remounts when the saved values change (after save/reset + refresh), so the fields show
 *  what is stored, not the last local edit. */
export function BrandingEditor(props: Props) {
  return <Editor key={JSON.stringify([props.look, props.colors, props.fonts])} {...props} />;
}

function Editor({ action, look: initialLook, colors: initial, fonts: initialFonts, productId }: Props) {
  const { toast } = useToast();
  const { state, pending, form } = useFormAction(async (prev: BrandingState, form: FormData) => {
    const next = await action(prev, form);
    if (next?.saved) toast({ title: next.message, tone: 'success' });
    return next;
  }, null);
  const [look, setLook] = useState(initialLook);
  const [colors, setColors] = useState(initial);
  const [changed, setChanged] = useState<BrandInput | undefined>(undefined);
  const [fonts, setFonts] = useState(initialFonts);
  const failures = contrastFailures(colors, look);
  const fix = failures.length ? readableColors(colors, look, changed) : null;

  const ownFonts = { fontHeading: fonts?.heading ?? null, fontBody: fonts?.body ?? null };
  const preview = previewVars({ look, colors, ...ownFonts }) as CSSProperties;

  return (
    <div className={styles.layout}>
      <form {...form} className={styles.form}>
        {productId ? <input type="hidden" name="productId" value={productId} /> : null}
        {fonts ? <LookPicker value={look} onChange={setLook} colors={colors} fonts={ownFonts} /> : null}
        <div className={styles.colors}>
          {BRAND_INPUTS.map((input) => (
            <Field key={input} label={BRAND_LABELS[input]}>
              <Input
                type="color"
                name={colorField(input)}
                value={colors[input]}
                onChange={(e) => {
                  setColors((c) => ({ ...c, [input]: e.target.value }));
                  setChanged(input);
                }}
              />
            </Field>
          ))}
        </div>
        {fonts ? (
          <div className={styles.colors}>
            <FontSelect label="Heading font" name="fontHeading" value={fonts.heading} onChange={(heading) => setFonts((f) => f && { ...f, heading })} />
            <FontSelect label="Body font" name="fontBody" value={fonts.body} onChange={(body) => setFonts((f) => f && { ...f, body })} />
          </div>
        ) : null}
        {failures.length ? (
          <div role="alert" className={styles.warning}>
            <Text tone="danger" variant="note">
              Some text would be hard to read. Change {failureColours(failures, changed)}, or let us pick readable shades.
            </Text>
            {fix ? (
              <div>
                <Button type="button" variant="secondary" size="sm" onClick={() => setColors(fix)}>
                  Use readable colours
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <div className={styles.actions}>
          <Button type="submit" variant="primary" size="sm" loading={pending} disabled={failures.length > 0}>
            {productId ? 'Save program colours' : 'Save branding'}
          </Button>
          <Button type="submit" name="intent" value="reset" variant="ghost" size="sm" disabled={pending}>
            {productId ? 'Use space colours' : 'Reset to defaults'}
          </Button>
        </div>
        {state && !state.saved ? (
          <Text role="alert" tone="danger" variant="note">
            {state.message}
          </Text>
        ) : null}
      </form>
      <div data-preview className={styles.preview} style={preview}>
        <Stack gap="base">
          <Text variant="eyebrow">
            Preview
          </Text>
          <Heading level={2} variant="title">
            Welcome to the masterclass
          </Heading>
          <Text tone="secondary">Every lesson, at your own pace.</Text>
          <Card>
            <CardBody>
              <Stack gap="tight">
                <Text>Lesson 1 · Foundations</Text>
                <div>
                  <Button type="button" variant="primary" size="sm">
                    Continue
                  </Button>
                </div>
              </Stack>
            </CardBody>
          </Card>
        </Stack>
      </div>
    </div>
  );
}
