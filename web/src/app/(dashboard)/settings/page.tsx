'use client';

import { useEffect } from 'react';
import { Card, Typography, Descriptions } from 'antd';
import { useNavigationStore } from '@/store/navigation';

export default function SettingsPage() {
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  useEffect(() => { finishNavigation(); }, [finishNavigation]);

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>Settings</Typography.Title>
      <Card title="System Information">
        <Descriptions column={1}>
          <Descriptions.Item label="System">Maintenance Ticketing & SLA System</Descriptions.Item>
          <Descriptions.Item label="Version">1.0.0</Descriptions.Item>
          <Descriptions.Item label="API URL">{process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}
