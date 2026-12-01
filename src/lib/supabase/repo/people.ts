// Supabase Repo: studio people. Semantics mirror src/lib/data/fake/fakePeopleRepo.ts; the rule lives
// in *_people.sql (add_person, customers.manage).
import type { Repo } from '@/lib/data/repo';
import { unwrapMaybe, type RepoCtx } from './context';

export type PeopleRepo = Pick<Repo, 'addPerson'>;

export function createPeopleRepo({ db }: RepoCtx): PeopleRepo {
  return {
    async addPerson(row) {
      // Null data = no account with the email.
      return unwrapMaybe(
        await (await db()).rpc('add_person', { target_space: row.spaceId, person_email: row.email, person_name: row.displayName }),
      );
    },
  };
}
