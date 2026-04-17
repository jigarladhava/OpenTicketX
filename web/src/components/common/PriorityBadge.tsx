'use client';

import { Tag } from 'antd';
import { Priority } from '@/types';

const PRIORITY_COLORS: Record<Priority, string> = {
  LOW: 'default',
  MEDIUM: 'blue',
  HIGH: 'orange',
  CRITICAL: 'red',
};

interface Props {
  priority: Priority;
}

export default function PriorityBadge({ priority }: Props) {
  return <Tag color={PRIORITY_COLORS[priority]}>{priority}</Tag>;
}
