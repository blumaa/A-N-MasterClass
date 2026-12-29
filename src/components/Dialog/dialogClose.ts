'use client';
// A form inside a dialog closes it after a success (ActionForm calls this). Outside a dialog: nothing.
// Context, so Server Components can put any form in a dialog without passing functions.
import { createContext, useContext } from 'react';

const DialogCloseContext = createContext<() => void>(() => {});

export const DialogCloseProvider = DialogCloseContext.Provider;
export const useDialogClose = (): (() => void) => useContext(DialogCloseContext);
