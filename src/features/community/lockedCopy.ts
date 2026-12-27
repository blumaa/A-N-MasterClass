// Locked community text (G29): a space's own community opens with any grant there; an organization's
// (`organizationName`) opens on sign-in.
export const lockedCopy = (organizationName: string | null): string =>
  organizationName
    ? `Sign in or join ${organizationName} free to take part.`
    : 'This community is for members. Get any program or coaching in this space to join.';
