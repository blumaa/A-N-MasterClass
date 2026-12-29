// Staff preview modes (G38). `member`: no staff role, own purchases kept. `unpaid`: own purchases hidden too.
export const VIEW_AS = ['member', 'unpaid'] as const;
export type ViewAs = (typeof VIEW_AS)[number];

export const parseViewAs = (raw: unknown): ViewAs | null => VIEW_AS.find((m) => m === raw) ?? null;
