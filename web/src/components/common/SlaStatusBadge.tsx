'use client';

import { Badge } from 'antd';
import { SlaStatus } from '@/types';

const STATUS_CONFIG: Record<SlaStatus, { status: 'success' | 'warning' | 'error'; text: string }> = {
  ON_TRACK: { status: 'success', text: 'On Track' },
  WARNING: { status: 'warning', text: 'Warning' },
  BREACHED: { status: 'error', text: 'Breached' },
};

interface Props {
  slaStatus: SlaStatus;
}

export default function SlaStatusBadge({ slaStatus }: Props) {
  const config = STATUS_CONFIG[slaStatus];
  return <Badge status={config.status} text={config.text} />;
}
