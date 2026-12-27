// Fixture for *.contract.test.ts: one throwaway is_test organization on the linked project, plus auth users
// made through it. cleanup() deletes the space (FK cascades) and the users.
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { supabasePublic } from '@/config/supabase';
import type { Database } from '@/lib/db/database.types';
import { adminClient } from '../../admin';
import type { Db } from '../context';

export const contractEnabled = Boolean(process.env.SUPABASE_SECRET_KEY);

export type ContractSpace = {
  admin: Db;
  /** The organization's own space. */
  spaceId: string;
  slug: string;
  /** Unique, lowercase email for this run. */
  email: (name: string) => string;
  /** Auth user (+ profiles row via trigger); deleted by cleanup(). */
  newUser: (name: string) => Promise<string>;
  /** Publishable-key client signed in as a user made by newUser, for checks that read auth.uid(). */
  signIn: (name: string, id: string) => Promise<Db>;
  /** Extra is_test space (one community per space), its own organization or in one; deleted by cleanup(). */
  newSpace: (name: string, organizationId?: string) => Promise<string>;
  cleanup: () => Promise<void>;
};

export async function createContractSpace(domain: string): Promise<ContractSpace> {
  const admin = adminClient();
  const run = `${domain}-${Date.now().toString(36)}`;
  const slug = `contract-${run}`;
  const spaceId = randomUUID();
  const { error } = await admin.from('spaces').insert({ id: spaceId, organization_id: spaceId, slug, name: `Contract ${domain}`, is_test: true });
  if (error) throw error;
  const userIds: string[] = [];
  const spaceIds: string[] = [spaceId];
  const email = (name: string) => `contract+${run}-${name}@example.com`.toLowerCase();

  return {
    admin,
    spaceId,
    slug,
    email,
    async newUser(name) {
      const created = await admin.auth.admin.createUser({ email: email(name), email_confirm: true });
      if (created.error) throw created.error;
      userIds.push(created.data.user.id);
      return created.data.user.id;
    },
    async signIn(name, id) {
      const password = randomUUID();
      const upd = await admin.auth.admin.updateUserById(id, { password });
      if (upd.error) throw upd.error;
      const { url, publishableKey } = supabasePublic();
      const client = createClient<Database>(url, publishableKey, { auth: { persistSession: false } });
      const signed = await client.auth.signInWithPassword({ email: email(name), password });
      if (signed.error) throw signed.error;
      return client;
    },
    async newSpace(name, organizationId) {
      const id = randomUUID();
      const extra = await admin
        .from('spaces')
        .insert({ id, organization_id: organizationId ?? id, slug: `${slug}-${name}`.toLowerCase(), name: `Contract ${domain} ${name}`, is_test: true });
      if (extra.error) throw extra.error;
      spaceIds.push(id);
      return id;
    },
    async cleanup() {
      await admin.from('spaces').delete().in('id', spaceIds);
      for (const id of userIds) await admin.auth.admin.deleteUser(id);
    },
  };
}
