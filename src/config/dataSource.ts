// Data source SSOT. Only module that reads DATA_SOURCE.
// fake = in-memory repo + cookie dev login (no DB yet). supabase = real backend.

type Env = Record<string, string | undefined>;

export const DATA_SOURCES = ['fake', 'supabase'] as const;
export type DataSource = (typeof DATA_SOURCES)[number];

export function readDataSource(env: Env): DataSource {
  const value = env.DATA_SOURCE;
  if (!DATA_SOURCES.includes(value as DataSource)) {
    throw new Error(`DATA_SOURCE must be one of ${DATA_SOURCES.join(', ')}; got ${JSON.stringify(value)}`);
  }
  return value as DataSource;
}

/** Dev-only output (e.g. claim links in the server log while email is not set up). Never production. */
export const devLogsAllowed = (env: Env): boolean => env.NODE_ENV !== 'production';

/** Dev login switcher: fake data only, never in production. */
export const devAuthAllowed = (env: Env): boolean => readDataSource(env) === 'fake' && devLogsAllowed(env);

/** Sample data signs in by picking a person instead of a password. Storybook turns it off (SIGN_IN_PAGE=real) to show the real page. */
export const signsInByName = (env: Env): boolean => readDataSource(env) === 'fake' && env.SIGN_IN_PAGE !== 'real';

/** Sample data: sent emails are read on a page of the app (/dev/mail). Off in Storybook, like the sign-in by name. */
export const readsSampleMail = (env: Env): boolean => devAuthAllowed(env) && signsInByName(env);

export const dataSource = (): DataSource => readDataSource(process.env);
