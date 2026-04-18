'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Typography, Tag, Select, Button, Modal, Input, Space, App, Descriptions } from 'antd';
import { penaltiesApi } from '@/services/endpoints';
import { PenaltyCalculation, PaginatedResponse } from '@/types';
import { useNavigationStore } from '@/store/navigation';

const statusColors: Record<string, string> = {
  DRAFT: 'default',
  PENDING_REVIEW: 'blue',
  APPROVED: 'green',
  WAIVED: 'orange',
  REJECTED: 'red',
};

export default function PenaltiesPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<PenaltyCalculation> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [billingCycle, setBillingCycle] = useState('');
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<PenaltyCalculation | null>(null);
  const [reviewAction, setReviewAction] = useState<string>('');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  const [waiveModalOpen, setWaiveModalOpen] = useState(false);
  const [waiveTarget, setWaiveTarget] = useState<PenaltyCalculation | null>(null);
  const [waiverReason, setWaiverReason] = useState('');
  const [waiveLoading, setWaiveLoading] = useState(false);

  const fetchData = async (p = page, st = statusFilter, bc = billingCycle) => {
    setLoading(true);
    try {
      const { data: res } = await penaltiesApi.list({
        page: p,
        limit: 20,
        status: st || undefined,
        billingCycle: bc || undefined,
      });
      setData(res);
    } catch {
      messageApi.error('Failed to load penalties');
    } finally {
      setLoading(false);
      finishNavigation();
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleReview = async () => {
    if (!reviewTarget || !reviewAction) return;
    setReviewLoading(true);
    try {
      await penaltiesApi.review(reviewTarget.id, {
        status: reviewAction,
        remarks: reviewRemarks || undefined,
      });
      messageApi.success(`Penalty ${reviewAction === 'APPROVED' ? 'approved' : 'rejected'} successfully`);
      setReviewModalOpen(false);
      setReviewTarget(null);
      setReviewAction('');
      setReviewRemarks('');
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to review penalty');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleWaive = async () => {
    if (!waiveTarget || !waiverReason.trim()) {
      messageApi.warning('Waiver reason is required');
      return;
    }
    setWaiveLoading(true);
    try {
      await penaltiesApi.waive(waiveTarget.id, { waiverReason, remarks: undefined });
      messageApi.success('Penalty waived successfully');
      setWaiveModalOpen(false);
      setWaiveTarget(null);
      setWaiverReason('');
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to waive penalty');
    } finally {
      setWaiveLoading(false);
    }
  };

  const formatCurrency = (v: number) => (v != null ? `₹${v.toLocaleString('en-IN')}` : '-');

  const columns = [
    { title: 'Penalty No.', dataIndex: 'penaltyNumber', key: 'penaltyNumber' },
    {
      title: 'Ticket',
      key: 'ticket',
      render: (_: any, r: PenaltyCalculation) => r.ticket?.ticketNumber ?? '-',
    },
    {
      title: 'Contract',
      key: 'contract',
      render: (_: any, r: PenaltyCalculation) => r.contract?.contractNumber ?? '-',
    },
    { title: 'Billing Cycle', dataIndex: 'billingCycle', key: 'billingCycle' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s.replace(/_/g, ' ')}</Tag>,
    },
    {
      title: 'Total Penalty (₹)',
      dataIndex: 'totalPenaltyAmount',
      key: 'totalPenaltyAmount',
      render: (v: number) => formatCurrency(v),
    },
    {
      title: 'Capped Amount (₹)',
      dataIndex: 'cappedPenaltyAmount',
      key: 'cappedPenaltyAmount',
      render: (v: number) => formatCurrency(v),
    },
    {
      title: 'Final Amount (₹)',
      dataIndex: 'finalPenaltyAmount',
      key: 'finalPenaltyAmount',
      render: (v: number) => <strong>{formatCurrency(v)}</strong>,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: PenaltyCalculation) => (
        <Space>
          {(r.status === 'DRAFT' || r.status === 'PENDING_REVIEW') && (
            <Button
              size="small"
              type="primary"
              onClick={() => {
                setReviewTarget(r);
                setReviewAction('');
                setReviewRemarks('');
                setReviewModalOpen(true);
              }}
            >
              Review
            </Button>
          )}
          {r.status !== 'WAIVED' && r.status !== 'REJECTED' && (
            <Button
              size="small"
              onClick={() => {
                setWaiveTarget(r);
                setWaiverReason('');
                setWaiveModalOpen(true);
              }}
            >
              Waive
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 16 }}>
        Penalties
      </Typography.Title>
      <Card style={{ marginBottom: 16 }}>
        <Space>
          <Select
            placeholder="Filter by status"
            allowClear
            style={{ width: 200 }}
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
              fetchData(1, v, billingCycle);
            }}
            options={[
              { label: 'DRAFT', value: 'DRAFT' },
              { label: 'PENDING REVIEW', value: 'PENDING_REVIEW' },
              { label: 'APPROVED', value: 'APPROVED' },
              { label: 'WAIVED', value: 'WAIVED' },
              { label: 'REJECTED', value: 'REJECTED' },
            ]}
          />
          <Input
            placeholder="Billing cycle"
            allowClear
            style={{ width: 200 }}
            value={billingCycle}
            onChange={(e) => setBillingCycle(e.target.value)}
            onPressEnter={() => {
              setPage(1);
              fetchData(1, statusFilter, billingCycle);
            }}
            onClear={() => {
              setBillingCycle('');
              setPage(1);
              fetchData(1, statusFilter, '');
            }}
          />
        </Space>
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
            onChange: (p) => {
              setPage(p);
              fetchData(p);
            },
          }}
          size="small"
        />
      </Card>

      <Modal
        title="Review Penalty"
        open={reviewModalOpen}
        onCancel={() => {
          setReviewModalOpen(false);
          setReviewTarget(null);
        }}
        onOk={handleReview}
        confirmLoading={reviewLoading}
        okButtonProps={{ disabled: !reviewAction }}
      >
        {reviewTarget && (
          <>
            <Descriptions column={1} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Penalty No.">{reviewTarget.penaltyNumber}</Descriptions.Item>
              <Descriptions.Item label="Total Penalty">{formatCurrency(reviewTarget.totalPenaltyAmount)}</Descriptions.Item>
              <Descriptions.Item label="Capped Amount">{formatCurrency(reviewTarget.cappedPenaltyAmount)}</Descriptions.Item>
              <Descriptions.Item label="Final Amount">{formatCurrency(reviewTarget.finalPenaltyAmount)}</Descriptions.Item>
            </Descriptions>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>Decision</div>
              <Select
                placeholder="Select action"
                style={{ width: '100%' }}
                value={reviewAction || undefined}
                onChange={setReviewAction}
                options={[
                  { label: 'Approve', value: 'APPROVED' },
                  { label: 'Reject', value: 'REJECTED' },
                ]}
              />
            </div>
            <div>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>Remarks</div>
              <Input.TextArea
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                placeholder="Enter remarks (optional)"
              />
            </div>
          </>
        )}
      </Modal>

      <Modal
        title="Waive Penalty"
        open={waiveModalOpen}
        onCancel={() => {
          setWaiveModalOpen(false);
          setWaiveTarget(null);
        }}
        onOk={handleWaive}
        confirmLoading={waiveLoading}
        okButtonProps={{ disabled: !waiverReason.trim() }}
      >
        {waiveTarget && (
          <>
            <Descriptions column={1} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Penalty No.">{waiveTarget.penaltyNumber}</Descriptions.Item>
              <Descriptions.Item label="Final Amount">{formatCurrency(waiveTarget.finalPenaltyAmount)}</Descriptions.Item>
            </Descriptions>
            <div>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>Waiver Reason</div>
              <Input.TextArea
                rows={4}
                value={waiverReason}
                onChange={(e) => setWaiverReason(e.target.value)}
                placeholder="Enter reason for waiver (required)"
              />
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
