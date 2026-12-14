// Locked community text (G29): space community opens with any grant there; hub opens on sign-in.
export const lockedCopy = (hub: boolean): string =>
  hub
    ? 'Sign in or join Discover Kinbaku free to take part.'
    : 'This community is for members. Get any program or coaching in this space to join.';
