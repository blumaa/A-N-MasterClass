'use client';
// ActionForm bound to the club studio action.
import { ActionForm, type ActionFormProps } from '@/components/ActionForm/ActionForm';
import { editClubsAction } from '../actions';

export function ClubForm(props: Omit<ActionFormProps, 'action'>) {
  return <ActionForm action={editClubsAction} done="Saved" {...props} />;
}
