'use client';

import { useEffect, useState } from 'react';
import { Table, Input, Select, Button, Space, Card, Typography, Tag, Row, Col, DatePicker, App } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { ticketsApi } from '@/services/endpoints';
import { Ticket, PaginatedResponse, TicketStatus, Priority, SlaStatus } from '@/types';
import TicketStatusTag from '@/components/common/TicketStatusTag';
import SlaStatusBadge from '@/components/common/SlaStatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import { useNavigationStore } from '@/store/navigation';

const { RangePicker } = DatePicker;

export default function TicketsListPage() {
  const router = useRouter();
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<Ticket> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<any>({});
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const { data: res } = await ticketsApi.list({ page: p, limit: 20, ...f });
      setData(res);
    } catch {
      messageApi.error('Failed to load tickets');
    } finally {
      setLoading(false);
      finishNavigation();
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleFilter = (key: string, value: any) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    fetchData(1, newFilters);
  };

  const columns = [
    { title: 'Ticket #', dataIndex: 'ticketNumber', key: 'ticketNumber', render: (t: string, r: Ticket) => <a onClick={() => router.push(`/tickets/${r.id}`)}>{t}</a> },
    { title: 'Subject', dataIndex: 'subject', key: 'subject', ellipsis: true },
    { title: 'Priority', dataIndex: 'priority', key: 'priority', width: 100, render: (p: any) => <PriorityBadge priority={p} /> },
    { title: 'Status', dataIndex: 'status', key: 'status', width: 140, render: (s: any) => <TicketStatusTag status={s} /> },
    { title: 'SLA Status', dataIndex: 'slaStatus', key: 'slaStatus', width: 120, render: (s: any) => <SlaStatusBadge slaStatus={s} /> },
    { title: 'Contract', key: 'contract', width: 140, render: (_: any, r: Ticket) => r.contract?.contractNumber ?? '-' },
    { title: 'Vendor', key: 'vendor', width: 140, render: (_: any, r: Ticket) => r.vendor?.vendorName ?? '-' },
    { title: 'Engineer', key: 'engineer', width: 140, render: (_: any, r: Ticket) => { const e = r.assignedFieldEngineer; return e ? `${e.firstName} ${e.lastName}` : '-'; } },
    { title: 'Created', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (d: string) => new Date(d).toLocaleDateString() },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Tickets</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/tickets/new')}>
          New Ticket
        </Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} md={6}>
            <Input placeholder="Search tickets..." prefix={<SearchOutlined />} allowClear onChange={(e) => handleFilter('search', e.target.value)} />
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Select placeholder="Status" allowClear style={{ width: '100%' }} onChange={(v) => handleFilter('status', v)}
              options={['NEW','ASSIGNED','SITE_VISIT_STARTED','UNDER_RECTIFICATION','WAITING','RESOLVED','VERIFIED','CLOSED'].map(s => ({ label: s.replace(/_/g, ' '), value: s }))} />
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Select placeholder="Priority" allowClear style={{ width: '100%' }} onChange={(v) => handleFilter('priority', v)}
              options={['LOW','MEDIUM','HIGH','CRITICAL'].map(p => ({ label: p, value: p }))} />
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Select placeholder="SLA Status" allowClear style={{ width: '100%' }} onChange={(v) => handleFilter('slaStatus', v)}
              options={['ON_TRACK','WARNING','BREACHED'].map(s => ({ label: s.replace(/_/g, ' '), value: s }))} />
          </Col>
        </Row>
      </Card>
      <Card>
        <Table
          dataSource={data?.data ?? []}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            total: data?.meta.total ?? 0,
            pageSize: 20,
            onChange: (p) => { setPage(p); fetchData(p); },
            showTotal: (total) => `${total} tickets`,
          }}
          size="small"
        />
      </Card>
    </div>
  );
}
