'use client';

import { Tag } from 'antd';
import { TicketStatus } from '@/types';

const STATUS_COLORS: Record<TicketStatus, string> = {
  NEW: 'blue',
  ASSIGNED: 'cyan',
  SITE_VISIT_STARTED: 'geekblue',
  UNDER_RECTIFICATION: 'orange',
  WAITING: 'gold',
  RESOLVED: 'green',
  VERIFIED: 'lime',
  CLOSED: 'default',
};

const STATUS_LABELS: Record<TicketStatus, string> = {
  NEW: 'New',
  ASSIGNED: 'Assigned',
  SITE_VISIT_STARTED: 'Site Visit',
  UNDER_RECTIFICATION: 'Under Rectification',
  WAITING: 'Waiting',
  RESOLVED: 'Resolved',
  VERIFIED: 'Verified',
  CLOSED: 'Closed',
};

interface Props {
  status: TicketStatus;
}

export default function TicketStatusTag({ status }: Props) {
  return <Tag color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Tag>;
}
