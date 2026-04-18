'use client';

import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Typography } from 'antd';
import {
  TagOutlined,
  AlertOutlined,
  DollarOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { dashboardApi } from '@/services/endpoints';
import { DashboardStats, Ticket } from '@/types';
import TicketStatusTag from '@/components/common/TicketStatusTag';
import SlaStatusBadge from '@/components/common/SlaStatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useNavigationStore } from '@/store/navigation';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  useEffect(() => {
    dashboardApi.stats().then(({ data }) => {
      setStats(data);
      setLoading(false);
      finishNavigation();
    }).catch(() => { setLoading(false); finishNavigation(); });
  }, [finishNavigation]);

  if (loading) {
    return <PageSkeleton variant="stats-and-table" />;
  }

  if (!stats) return <div>Failed to load dashboard</div>;

  const ticketColumns = [
    { title: 'Ticket #', dataIndex: 'ticketNumber', key: 'ticketNumber', render: (t: string, r: Ticket) => <a href={`/tickets/${r.id}`}>{t}</a> },
    { title: 'Subject', dataIndex: 'subject', key: 'subject', ellipsis: true },
    { title: 'Priority', dataIndex: 'priority', key: 'priority', render: (p: any) => <PriorityBadge priority={p} /> },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: any) => <TicketStatusTag status={s} /> },
    { title: 'SLA', dataIndex: 'slaStatus', key: 'slaStatus', render: (s: any) => <SlaStatusBadge slaStatus={s} /> },
    { title: 'Contract', key: 'contract', render: (_: any, r: Ticket) => r.contract?.contractNumber ?? '-' },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>Dashboard</Typography.Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Active Tickets" value={stats.kpis.activeTickets} prefix={<TagOutlined />} valueStyle={{ color: '#1A365D' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="SLA Breaches" value={stats.kpis.slaBreaches} prefix={<AlertOutlined />} valueStyle={{ color: '#cf1322' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Pending Penalties" value={stats.kpis.pendingPenalties} prefix={<DollarOutlined />} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Engineers On-Site" value={stats.kpis.fieldEngineersOnSite} prefix={<TeamOutlined />} valueStyle={{ color: '#389e0d' }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={8}>
          <Card title="SLA Status">
            <Row gutter={16}>
              <Col span={8}><Statistic title="On Track" value={stats.sla.onTrack} valueStyle={{ color: '#389e0d', fontSize: 20 }} /></Col>
              <Col span={8}><Statistic title="Warning" value={stats.sla.warning} valueStyle={{ color: '#fa8c16', fontSize: 20 }} /></Col>
              <Col span={8}><Statistic title="Breached" value={stats.sla.breached} valueStyle={{ color: '#cf1322', fontSize: 20 }} /></Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Tickets by Priority">
            {stats.byPriority.map((p) => (
              <div key={p.priority} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <PriorityBadge priority={p.priority as any} />
                <Typography.Text strong>{p.count}</Typography.Text>
              </div>
            ))}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Overview">
            <Row gutter={16}>
              <Col span={12}><Statistic title="Active Vendors" value={stats.overview.totalVendors} /></Col>
              <Col span={12}><Statistic title="Active Contracts" value={stats.overview.activeContracts} /></Col>
            </Row>
            <Statistic title="Penalties This Month" value={stats.overview.penaltiesThisMonth} style={{ marginTop: 16 }} />
          </Card>
        </Col>
      </Row>

      <Card title="Recent Tickets" style={{ marginTop: 16 }}>
        <Table
          dataSource={stats.recentTickets}
          columns={ticketColumns}
          rowKey="id"
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
}
