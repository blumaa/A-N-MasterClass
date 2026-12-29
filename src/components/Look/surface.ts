// Class of an area the look paints: fill, text and button colours together.
import type { Surface } from '@/tokens/looks';
import styles from './surface.module.css';

export const surface = (name: Surface, ...own: string[]): string => [styles.surface, styles[name], ...own].join(' ');
