'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Typography, Tag, Select, Progress, Space, App, Spin } from 'antd';
import { useRouter } from 'next/navigation';
import { ticketsApi } from '@/services/endpoints';
import { Ticket, PaginatedResponse, SlaStatus } from '@/types';
import TicketStatusTag from '@/components/common/TicketStatusTag';
import PriorityBadge from '@/components/common/PriorityBadge';
import { useNavigationStore } from '@/store/navigation';

const SLA_STATUS_COLOR: Record<SlaStatus, string> = {
  ON_TRACK: 'green',
  WARNING: 'orange',
  BREACHED: 'red',
};

const EXCLUDED_STATUSES = ['CLOSED', 'VERIFIED', 'RESOLVED'];

export default function SlaMonitorPage() {
  const router = useRouter();
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<Ticket> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [slaFilter, setSlaFilter] = useState<SlaStatus | undefined>();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, status?: SlaStatus) => {
    setLoading(true);
    try {
      const params: any = {
        page: p,
        limit: 20,
        status: EXCLUDED_STATUSES.map(s => `!${s}`).join(','),
      };
      if (status) params.slaStatus = status;
      const { data: res } = await ticketsApi.list(params);
      setData(res);
    } catch {
      messageApi.error('Failed to load SLA data');
    } finally {
      setLoading(false);
      finishNavigation();
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSlaFilter = (value: SlaStatus | undefined) => {
    setSlaFilter(value);
    setPage(1);
    fetchData(1, value);
  };

  const columns = [
    {
      title: 'Ticket #',
      dataIndex: 'ticketNumber',
      key: 'ticketNumber',
      width: 130,
      render: (t: string, r: Ticket) => (
        <a onClick={() => router.push(`/tickets/${r.id}`)}>{t}</a>
      ),
    },
    {
      title: 'Subject',
      dataIndex: 'subject',
      key: 'subject',
      ellipsis: true,
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (p: any) => <PriorityBadge priority={p} />,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (s: any) => <TicketStatusTag status={s} />,
    },
    {
      title: 'SLA Status',
      dataIndex: 'slaStatus',
      key: 'slaStatus',
      width: 120,
      render: (s: SlaStatus) => (
        <Tag color={SLA_STATUS_COLOR[s]}>{s.replace(/_/g, ' ')}</Tag>
      ),
    },
    {
      title: 'SLA Timers',
      key: 'slaTimers',
      width: 100,
      align: 'center' as const,
      render: (_: any, r: Ticket) => r._count?.slaTimers ?? r.slaTimers?.length ?? 0,
    },
    {
      title: 'Paused',
      dataIndex: 'isSlaPaused',
      key: 'isSlaPaused',
      width: 90,
      align: 'center' as const,
      render: (paused: boolean) => (
        <Tag color={paused ? 'orange' : 'green'}>{paused ? 'Yes' : 'No'}</Tag>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>SLA Monitor</Typography.Title>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Space>
          <span>Filter by SLA Status:</span>
          <Select
            placeholder="All"
            allowClear
            style={{ width: 180 }}
            value={slaFilter}
            onChange={handleSlaFilter}
            options={[
              { label: 'On Track', value: 'ON_TRACK' },
              { label: 'Warning', value: 'WARNING' },
              { label: 'Breached', value: 'BREACHED' },
            ]}
          />
        </Space>
      </Card>
      <Card>
        <Spin spinning={loading}>
          <Table
            dataSource={data?.data ?? []}
            columns={columns}
            rowKey="id"
            pagination={{
              current: page,
              total: data?.meta.total ?? 0,
              pageSize: 20,
              onChange: (p) => { setPage(p); fetchData(p, slaFilter); },
              showTotal: (total) => `${total} tickets`,
            }}
            size="small"
          />
        </Spin>
      </Card>
    </div>
  );
}
