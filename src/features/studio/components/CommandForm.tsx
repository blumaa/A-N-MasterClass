'use client';
// ActionForm bound to the content command action.
import { ActionForm, type ActionFormProps } from '@/components/ActionForm/ActionForm';
import { editContentAction } from '../actions';

export function CommandForm(props: Omit<ActionFormProps, 'action'>) {
  return <ActionForm action={editContentAction} done="Saved" {...props} />;
}
