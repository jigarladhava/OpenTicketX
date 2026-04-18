'use client';

import { useEffect, useState } from 'react';
import { Tabs, Card, Table, Typography, Statistic, Row, Col, Select, Tag, Space, App, Spin } from 'antd';
import { reportsApi } from '@/services/endpoints';
import { Ticket } from '@/types';
import { useNavigationStore } from '@/store/navigation';

const { Title } = Typography;

interface SlaBreachRecord extends Ticket {
  breachHours?: number;
}

interface PenaltySummaryData {
  totalAmount: number;
  totalWaived: number;
  totalFinal: number;
  cycles: {
    billingCycle: string;
    totalPenalty: number;
    waivedAmount: number;
    finalAmount: number;
    count: number;
  }[];
}

interface VendorPerformanceRecord {
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  totalTickets: number;
  closedTickets: number;
  breachedTickets: number;
  avgResolutionHours: number;
  totalPenalties: number;
  resolutionRate: number;
  slaComplianceRate: number;
}

export default function ReportsPage() {
  const { message: messageApi } = App.useApp();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const [slaData, setSlaData] = useState<SlaBreachRecord[]>([]);
  const [slaLoading, setSlaLoading] = useState(false);
  const [slaStats, setSlaStats] = useState({ totalBreached: 0, avgBreachHours: 0 });

  const [penaltyData, setPenaltyData] = useState<PenaltySummaryData | null>(null);
  const [penaltyLoading, setPenaltyLoading] = useState(false);

  const [vendorData, setVendorData] = useState<VendorPerformanceRecord[]>([]);
  const [vendorLoading, setVendorLoading] = useState(false);

  const fetchSlaBreach = async () => {
    setSlaLoading(true);
    try {
      const { data: res } = await reportsApi.slaBreach();
      const tickets: SlaBreachRecord[] = res?.tickets ?? [];
      setSlaData(tickets);
      setSlaStats({
        totalBreached: res?.totalBreached ?? tickets.length,
        avgBreachHours: res?.avgBreachHours ?? 0,
      });
    } catch {
      messageApi.error('Failed to load SLA breach report');
    } finally {
      setSlaLoading(false);
      finishNavigation();
    }
  };

  const fetchPenaltySummary = async () => {
    setPenaltyLoading(true);
    try {
      const { data: res } = await reportsApi.penaltySummary();
      // Backend returns { totalAmount, totalWaived, totalFinal, byCycle: { [billingCycle]: { count, total, waived, final } } }
      const byCycle: Record<string, { count: number; total: number; waived: number; final: number }> = res?.byCycle ?? {};
      const cycles = Object.entries(byCycle).map(([billingCycle, v]) => ({
        billingCycle,
        totalPenalty: v.total,
        waivedAmount: v.waived,
        finalAmount: v.final,
        count: v.count,
      }));
      setPenaltyData({
        totalAmount: res?.totalAmount ?? 0,
        totalWaived: res?.totalWaived ?? 0,
        totalFinal: res?.totalFinal ?? 0,
        cycles,
      });
    } catch {
      messageApi.error('Failed to load penalty summary');
    } finally {
      setPenaltyLoading(false);
    }
  };

  const fetchVendorPerformance = async () => {
    setVendorLoading(true);
    try {
      const { data: res } = await reportsApi.vendorPerformance();
      // Backend returns an array of vendor performance records directly
      setVendorData(Array.isArray(res) ? res : []);
    } catch {
      messageApi.error('Failed to load vendor performance report');
    } finally {
      setVendorLoading(false);
    }
  };

  useEffect(() => {
    fetchSlaBreach();
  }, []);

  const slaColumns = [
    {
      title: 'Ticket #',
      dataIndex: 'ticketNumber',
      key: 'ticketNumber',
      render: (text: string) => <Typography.Link>{text}</Typography.Link>,
    },
    { title: 'Subject', dataIndex: 'subject', key: 'subject', ellipsis: true },
    {
      title: 'Contract',
      key: 'contract',
      render: (_: any, record: SlaBreachRecord) => record.contract?.contractNumber ?? '-',
    },
    {
      title: 'Vendor',
      key: 'vendor',
      render: (_: any, record: SlaBreachRecord) => record.vendor?.vendorName ?? '-',
    },
    {
      title: 'SLA Timers',
      key: 'slaTimers',
      render: (_: any, record: SlaBreachRecord) => {
        if (!record.slaTimers?.length) return '-';
        return (
          <Space size={[4, 4]} wrap>
            {record.slaTimers.map((timer) => (
              <Tag key={timer.id} color={timer.status === 'BREACHED' ? 'red' : timer.status === 'WARNING' ? 'orange' : 'green'}>
                {timer.slaDimension}: {timer.elapsedHours.toFixed(1)}/{timer.targetHours}h
              </Tag>
            ))}
          </Space>
        );
      },
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (d: string) => (d ? new Date(d).toLocaleDateString() : '-'),
    },
  ];

  const penaltyCycleColumns = [
    { title: 'Billing Cycle', dataIndex: 'billingCycle', key: 'billingCycle' },
    { title: 'Ticket Count', dataIndex: 'count', key: 'count', align: 'right' as const },
    {
      title: 'Total Penalty',
      dataIndex: 'totalPenalty',
      key: 'totalPenalty',
      align: 'right' as const,
      render: (v: number) => `₹${(v ?? 0).toLocaleString()}`,
    },
    {
      title: 'Waived',
      dataIndex: 'waivedAmount',
      key: 'waivedAmount',
      align: 'right' as const,
      render: (v: number) => `₹${(v ?? 0).toLocaleString()}`,
    },
    {
      title: 'Final Amount',
      dataIndex: 'finalAmount',
      key: 'finalAmount',
      align: 'right' as const,
      render: (v: number) => `₹${(v ?? 0).toLocaleString()}`,
    },
  ];

  const vendorColumns = [
    { title: 'Vendor', dataIndex: 'vendorName', key: 'vendorName' },
    { title: 'Code', dataIndex: 'vendorCode', key: 'vendorCode', width: 120 },
    { title: 'Total Tickets', dataIndex: 'totalTickets', key: 'totalTickets', align: 'right' as const },
    { title: 'Closed', dataIndex: 'closedTickets', key: 'closedTickets', align: 'right' as const },
    {
      title: 'Breached',
      dataIndex: 'breachedTickets',
      key: 'breachedTickets',
      align: 'right' as const,
      render: (v: number) => (v > 0 ? <Tag color="red">{v}</Tag> : <Tag color="green">{v}</Tag>),
    },
    {
      title: 'Avg Resolution (hrs)',
      dataIndex: 'avgResolutionHours',
      key: 'avgResolutionHours',
      align: 'right' as const,
      render: (v: number) => (v != null ? v.toFixed(1) : '-'),
    },
    {
      title: 'Total Penalties',
      dataIndex: 'totalPenalties',
      key: 'totalPenalties',
      align: 'right' as const,
      render: (v: number) => `₹${(v ?? 0).toLocaleString()}`,
    },
    {
      title: 'Resolution Rate',
      dataIndex: 'resolutionRate',
      key: 'resolutionRate',
      align: 'right' as const,
      render: (v: number) => {
        const pct = (v ?? 0).toFixed(1);
        const color = v >= 80 ? 'green' : v >= 50 ? 'orange' : 'red';
        return <Tag color={color}>{pct}%</Tag>;
      },
    },
    {
      title: 'SLA Compliance',
      dataIndex: 'slaComplianceRate',
      key: 'slaComplianceRate',
      align: 'right' as const,
      render: (v: number) => {
        const pct = (v ?? 0).toFixed(1);
        const color = v >= 80 ? 'green' : v >= 50 ? 'orange' : 'red';
        return <Tag color={color}>{pct}%</Tag>;
      },
    },
  ];

  const tabItems = [
    {
      key: 'sla-breach',
      label: 'SLA Breach Report',
      children: (
        <Spin spinning={slaLoading}>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={8}>
              <Card>
                <Statistic title="Total Breached" value={slaStats.totalBreached} />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic title="Avg Breach Hours" value={slaStats.avgBreachHours} suffix="hrs" precision={2} />
              </Card>
            </Col>
          </Row>
          <Card>
            <Table
              dataSource={slaData}
              columns={slaColumns}
              rowKey="id"
              loading={slaLoading}
              size="small"
              pagination={{ pageSize: 20, showTotal: (total) => `${total} records` }}
            />
          </Card>
        </Spin>
      ),
    },
    {
      key: 'penalty-summary',
      label: 'Penalty Summary',
      children: (
        <Spin spinning={penaltyLoading}>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={8}>
              <Card>
                <Statistic
                  title="Total Penalty Amount"
                  value={penaltyData?.totalAmount ?? 0}
                  prefix="₹"
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic
                  title="Total Waived"
                  value={penaltyData?.totalWaived ?? 0}
                  prefix="₹"
                  valueStyle={{ color: '#389e0d' }}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic
                  title="Total Final"
                  value={penaltyData?.totalFinal ?? 0}
                  prefix="₹"
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
          </Row>
          <Card title="Billing Cycles">
            <Table
              dataSource={penaltyData?.cycles ?? []}
              columns={penaltyCycleColumns}
              rowKey="billingCycle"
              loading={penaltyLoading}
              size="small"
              pagination={{ pageSize: 20, showTotal: (total) => `${total} cycles` }}
            />
          </Card>
        </Spin>
      ),
    },
    {
      key: 'vendor-performance',
      label: 'Vendor Performance',
      children: (
        <Spin spinning={vendorLoading}>
          <Card>
            <Table
              dataSource={vendorData}
              columns={vendorColumns}
              rowKey="vendorId"
              loading={vendorLoading}
              size="small"
              pagination={{ pageSize: 20, showTotal: (total) => `${total} vendors` }}
            />
          </Card>
        </Spin>
      ),
    },
  ];

  const handleTabChange = (key: string) => {
    if (key === 'sla-breach' && slaData.length === 0 && !slaLoading) {
      fetchSlaBreach();
    } else if (key === 'penalty-summary' && !penaltyData && !penaltyLoading) {
      fetchPenaltySummary();
    } else if (key === 'vendor-performance' && vendorData.length === 0 && !vendorLoading) {
      fetchVendorPerformance();
    }
  };

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>Reports</Title>
      <Tabs items={tabItems} onChange={handleTabChange} />
    </div>
  );
}
