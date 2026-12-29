// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isOrganizationPage } from './organizationPages';

describe('isOrganizationPage', () => {
  it.each(['/home', '/join', '/community', '/community/general', '/messages/1', '/studio/spaces/new', '/studio/email', '/studio/communities/c1'])('%s: organization', (path) => {
    expect(isOrganizationPage(path)).toBe(true);
  });

  it.each(['/', '/login', '/homework', '/open-community', '/open-studio', '/studio', '/studio/communities', '/studio/communities/', '/programs/home', '/settings/profile'])('%s: space', (path) => {
    expect(isOrganizationPage(path)).toBe(false);
  });
});
