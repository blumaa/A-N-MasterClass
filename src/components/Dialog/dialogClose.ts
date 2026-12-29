'use client';
// A form inside a dialog closes it after a success (ActionForm calls this). Outside a dialog: nothing.
// Context, so Server Components can put any form in a dialog without passing functions.
import { createContext, useContext } from 'react';

const outside = () => {};
const DialogCloseContext = createContext<() => void>(outside);

export const DialogCloseProvider = DialogCloseContext.Provider;
/** A dialog guards typed text itself. */
export const useInDialog = (): boolean => useContext(DialogCloseContext) !== outside;
export const useDialogClose = (): (() => void) => useContext(DialogCloseContext);
