import preview from '#storybook/preview';
import { SharedCertificateCard } from '@/features/programs/components/SharedCertificateCard';
import { NOW } from './sample';

const meta = preview.meta({ title: 'Components/Content/Certificate', component: SharedCertificateCard, tags: ['autodocs'] });

export const Default = meta.story({ args: { spaceName: 'Sample space', logoSrc: null, certificate: { memberName: 'Robin', programTitle: 'First steps', issuedAt: NOW, serial: 'SAMPLE-0001' } } });
