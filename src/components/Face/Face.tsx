'use client';
// Photo (or initials) beside a person's name. Pages that show people wrap them in <Faces>:
// profile id -> photo URL. No provider or no photo: initials.
import { createContext, useContext, type ReactNode } from 'react';
import { Avatar } from '@/components/ui/mds';

export type FaceMap = Readonly<Record<string, string>>;

const FacesContext = createContext<FaceMap>({});

export function Faces({ photos, children }: { photos: FaceMap; children: ReactNode }) {
  return <FacesContext value={photos}>{children}</FacesContext>;
}

const TONES = [1, 2, 3, 4, 5] as const;

/** Same person, same colour. */
const toneOf = (name: string) => TONES[[...name].reduce((sum, c) => sum + c.codePointAt(0)!, 0) % TONES.length];

/** Decorative: the name is always written next to it. */
export function Face({ person, size = 'md' }: { person: { id: string; name: string }; size?: 'sm' | 'md' }) {
  const photos = useContext(FacesContext);
  return <Avatar name={person.name} src={photos[person.id]} size={size} tone={toneOf(person.name)} decorative />;
}
