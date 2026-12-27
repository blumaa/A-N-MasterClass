// Email: Storybook never sends anything.
import { unavailable } from './unavailable';

const mail = { createTransport: unavailable('Email') };
export default mail;
