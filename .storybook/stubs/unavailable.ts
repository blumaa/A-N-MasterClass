/** Stand-in for something only a server can do. */
export const unavailable = (what: string) => (): never => {
  throw new Error(`${what} is not available in Storybook`);
};
