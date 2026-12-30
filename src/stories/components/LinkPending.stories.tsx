import preview from '#storybook/preview';
import styles from '@/components/ui/LinkPending.module.css';

/** The line at the top of the screen while a clicked link's page loads. Drawn alone: stories have no page to wait for. */
const meta = preview.meta({ title: 'Components/Links/Loading line', render: () => <span aria-hidden data-link-pending className={styles.line} /> });

export const Loading = meta.story();
