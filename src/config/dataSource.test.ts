import { describe, expect, it } from 'vitest';
import { devAuthAllowed, devLogsAllowed, signsInByName, readDataSource } from './dataSource';

describe('readDataSource', () => {
  it('reads fake and supabase', () => {
    expect(readDataSource({ DATA_SOURCE: 'fake' })).toBe('fake');
    expect(readDataSource({ DATA_SOURCE: 'supabase' })).toBe('supabase');
  });

  it('refuses missing or unknown values', () => {
    expect(() => readDataSource({})).toThrow(/DATA_SOURCE/);
    expect(() => readDataSource({ DATA_SOURCE: 'mongo' })).toThrow(/DATA_SOURCE/);
  });
});

describe('devAuthAllowed', () => {
  it('only with fake data outside production', () => {
    expect(devAuthAllowed({ DATA_SOURCE: 'fake', NODE_ENV: 'development' })).toBe(true);
    expect(devAuthAllowed({ DATA_SOURCE: 'fake', NODE_ENV: 'production' })).toBe(false);
    expect(devAuthAllowed({ DATA_SOURCE: 'supabase', NODE_ENV: 'development' })).toBe(false);
  });
});

describe('devLogsAllowed', () => {
  it('is on outside production, whatever the data source', () => {
    expect(devLogsAllowed({ NODE_ENV: 'development' })).toBe(true);
    expect(devLogsAllowed({ NODE_ENV: 'test' })).toBe(true);
    expect(devLogsAllowed({ NODE_ENV: 'production' })).toBe(false);
  });
});

describe('signsInByName', () => {
  it('sample data picks a person, unless the real sign-in page is asked for', () => {
    expect(signsInByName({ DATA_SOURCE: 'fake' })).toBe(true);
    expect(signsInByName({ DATA_SOURCE: 'fake', SIGN_IN_PAGE: 'real' })).toBe(false);
    expect(signsInByName({ DATA_SOURCE: 'supabase' })).toBe(false);
  });
});
