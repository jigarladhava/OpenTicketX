'use client';

import { useEffect, useState } from 'react';
import { Card, Descriptions, Table, Tag, Button, Space, Modal, Input, Select, Typography, Timeline, Tabs, Spin, App, Row, Col, Progress, message } from 'antd';
import { ArrowLeftOutlined, PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import { ticketsApi, contractsApi, usersApi, penaltiesApi } from '@/services/endpoints';
import { Ticket, SlaTimer, User } from '@/types';
import TicketStatusTag from '@/components/common/TicketStatusTag';
import SlaStatusBadge from '@/components/common/SlaStatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';

export default function TicketDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { message: messageApi } = App.useApp();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [engineers, setEngineers] = useState<User[]>([]);
  const [selectedEngineerId, setSelectedEngineerId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [assignmentHistory, setAssignmentHistory] = useState<any[]>([]);

  const [penaltyCalculation, setPenaltyCalculation] = useState<any | null>(null);

  useEffect(() => {
    if (id) {
      ticketsApi.get(id).then(({ data }) => { setTicket(data); setLoading(false); }).catch(() => { messageApi.error('Failed to load ticket'); setLoading(false); });
      ticketsApi.getAssignmentHistory(id).then(({ data }) => setAssignmentHistory(data)).catch(() => {});
    }
  }, [id]);

  useEffect(() => {
    if (ticket?.contractId) {
      contractsApi.get(ticket.contractId).then(({ data }) => {
        const contractUsers = (data.contractUsers || []).map((cu: any) => ({
          id: cu.user.id,
          firstName: cu.user.firstName,
          lastName: cu.user.lastName,
          email: cu.user.email,
          phone: cu.user.phone,
          isActive: cu.user.isActive,
          userType: cu.user.userType,
          roles: cu.user.roles,
          createdAt: cu.user.createdAt || new Date().toISOString(),
          updatedAt: cu.user.updatedAt || new Date().toISOString(),
        }));
        const vendorUsers = (data.vendor?.contractorUsers || []).map((cu: any) => ({
          id: cu.user.id,
          firstName: cu.user.firstName,
          lastName: cu.user.lastName,
          email: cu.user.email,
          phone: cu.user.phone,
          isActive: cu.user.isActive,
          userType: cu.user.userType,
          roles: cu.user.roles,
          isManager: cu.isManager,
          createdAt: cu.user.createdAt || new Date().toISOString(),
          updatedAt: cu.user.updatedAt || new Date().toISOString(),
        }));
        setEngineers([...contractUsers, ...vendorUsers]);
      }).catch(() => {
        usersApi.list({ roles: ['FIELD_ENGINEER'], limit: 100 }).then(({ data }) => {
          setEngineers(data.data);
        });
      });
    } else {
      usersApi.list({ roles: ['FIELD_ENGINEER'], limit: 100 }).then(({ data }) => {
        setEngineers(data.data);
      });
    }
  }, [ticket?.contractId]);

  const handleAssign = async () => {
    if (!selectedEngineerId) {
      messageApi.warning('Please select an engineer');
      return;
    }
    setAssigning(true);
    try {
      const { data } = await ticketsApi.transitionStatus(id, { 
        status: 'ASSIGNED', 
        assignedFieldEngineerId: selectedEngineerId 
      });
      setTicket(data);
      setAssignModalOpen(false);
      setSelectedEngineerId(null);
      messageApi.success('Ticket assigned successfully');
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to assign ticket');
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusTransition = async (status: string) => {
    try {
      let extra: any = {};
      if (status === 'ASSIGNED') {
        extra.assignedFieldEngineerId = ticket?.assignedFieldEngineerId;
      }
      const { data } = await ticketsApi.transitionStatus(id, { status, ...extra });
      setTicket(data);
      messageApi.success(`Status changed to ${status}`);
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Status transition failed');
    }
  };

  const handlePauseSla = async () => {
    Modal.confirm({
      title: 'Pause SLA',
      content: <Input.TextArea id="pause-reason" placeholder="Reason for pausing SLA" />,
      onOk: async () => {
        const reason = (document.getElementById('pause-reason') as HTMLTextAreaElement)?.value;
        try {
          await ticketsApi.pauseSla(id, reason);
          messageApi.success('SLA paused');
          const { data } = await ticketsApi.get(id);
          setTicket(data);
        } catch { messageApi.error('Failed to pause SLA'); }
      },
    });
  };

  const handleResumeSla = async () => {
    try {
      await ticketsApi.resumeSla(id);
      messageApi.success('SLA resumed');
      const { data } = await ticketsApi.get(id);
      setTicket(data);
    } catch { messageApi.error('Failed to resume SLA'); }
  };

  const handleCalculatePenalty = async () => {
    try {
      const { data } = await penaltiesApi.calculate(id);
      const calculations = data.calculations || [];
      setPenaltyCalculation(calculations[0] || null);
      const { data: updatedTicket } = await ticketsApi.get(id);
      setTicket(updatedTicket);
      messageApi.success('Penalty calculated successfully');
    } catch { messageApi.error('Failed to calculate penalty'); }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  if (!ticket) return <div>Ticket not found</div>;

  const instrumentColumns = [
    { title: 'Code', dataIndex: ['instrument', 'instrumentCode'], key: 'code' },
    { title: 'Name', dataIndex: ['instrument', 'instrumentName'], key: 'name' },
    { title: 'Type', dataIndex: ['instrument', 'instrumentType'], key: 'type' },
  ];

  const visitColumns = [
    { title: 'Engineer', key: 'engineer', render: (_: any, r: any) => r.engineer ? `${r.engineer.firstName} ${r.engineer.lastName}` : '-' },
    { title: 'Check In', dataIndex: 'checkInTime', key: 'checkIn', render: (d: string) => d ? new Date(d).toLocaleString() : '-' },
    { title: 'Check Out', dataIndex: 'checkOutTime', key: 'checkOut', render: (d: string) => d ? new Date(d).toLocaleString() : 'In Progress' },
    { title: 'Geo Valid', dataIndex: 'isWithinGeofence', key: 'geo', render: (v: boolean) => v === true ? <Tag color="green">Yes</Tag> : v === false ? <Tag color="red">No</Tag> : '-' },
    { title: 'Work', dataIndex: 'workPerformed', key: 'work', ellipsis: true },
  ];

  const penaltyColumns = [
    { title: 'Category', dataIndex: 'penaltyCategory', key: 'cat' },
    { title: 'Description', dataIndex: 'description', key: 'desc', ellipsis: true },
    { title: 'Amount', dataIndex: 'amount', key: 'amount', render: (v: number) => `₹${Number(v).toLocaleString()}` },
  ];

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/tickets')} style={{ marginBottom: 16 }}>Back to Tickets</Button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Space>
          <Typography.Title level={4} style={{ margin: 0 }}>{ticket.ticketNumber}</Typography.Title>
          <TicketStatusTag status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          <SlaStatusBadge slaStatus={ticket.slaStatus} />
        </Space>
        <Space>
          {ticket.isSlaPaused ? (
            <Button icon={<PlayCircleOutlined />} onClick={handleResumeSla}>Resume SLA</Button>
          ) : (
            ticket.status !== 'CLOSED' && ticket.status !== 'RESOLVED' && (
              <Button icon={<PauseCircleOutlined />} onClick={handlePauseSla}>Pause SLA</Button>
            )
          )}
          {ticket.status === 'NEW' && <Button type="primary" onClick={() => setAssignModalOpen(true)}>Assign</Button>}
          {ticket.status === 'ASSIGNED' && <Button type="primary" onClick={() => handleStatusTransition('SITE_VISIT_STARTED')}>Start Site Visit</Button>}
          {ticket.status === 'SITE_VISIT_STARTED' && <Button type="primary" onClick={() => handleStatusTransition('UNDER_RECTIFICATION')}>Start Rectification</Button>}
          {ticket.status === 'UNDER_RECTIFICATION' && <Button type="primary" onClick={() => handleStatusTransition('RESOLVED')}>Resolve</Button>}
          {ticket.status === 'RESOLVED' && <Button type="primary" onClick={() => handleStatusTransition('VERIFIED')}>Verify</Button>}
          {ticket.status === 'VERIFIED' && <Button type="primary" onClick={() => handleStatusTransition('CLOSED')}>Close</Button>}
          {ticket.status === 'RESOLVED' && ticket.ticketPenalties?.length === 0 && (
            <Button onClick={handleCalculatePenalty}>Calculate Penalty</Button>
          )}
        </Space>
      </div>

      <Modal
        title="Assign Ticket"
        open={assignModalOpen}
        onOk={handleAssign}
        onCancel={() => { setAssignModalOpen(false); setSelectedEngineerId(null); }}
        confirmLoading={assigning}
      >
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Select Engineer</label>
          <Select
            style={{ width: '100%' }}
            placeholder="Choose an engineer..."
            value={selectedEngineerId}
            onChange={setSelectedEngineerId}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
            options={engineers.map((e) => ({
              value: e.id,
              label: `${e.firstName} ${e.lastName} (${e.roles?.[0]?.role || 'ENGINEER'})`,
            }))}
          />
        </div>
      </Modal>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="Ticket Details">
            <Descriptions column={2} size="small">
              <Descriptions.Item label="Subject" span={2}>{ticket.subject}</Descriptions.Item>
              <Descriptions.Item label="Description" span={2}>{ticket.description || '-'}</Descriptions.Item>
              <Descriptions.Item label="Contract">{ticket.contract?.contractNumber ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="Vendor">{ticket.vendor?.vendorName ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="Site">{ticket.siteLocation?.siteName ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="Failure Type">{ticket.failureType?.replace(/_/g, ' ') ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="Assigned To">{ticket.assignedFieldEngineer ? `${ticket.assignedFieldEngineer.firstName} ${ticket.assignedFieldEngineer.lastName}` : <Tag color="red">Unassigned</Tag>}</Descriptions.Item>
              <Descriptions.Item label="Created By">{ticket.createdBy ? `${ticket.createdBy.firstName} ${ticket.createdBy.lastName}` : '-'}</Descriptions.Item>
              <Descriptions.Item label="Created">{new Date(ticket.createdAt).toLocaleString()}</Descriptions.Item>
              {ticket.rootCause && <Descriptions.Item label="Root Cause" span={2}>{ticket.rootCause}</Descriptions.Item>}
              {ticket.correctiveAction && <Descriptions.Item label="Corrective Action" span={2}>{ticket.correctiveAction}</Descriptions.Item>}
            </Descriptions>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="SLA Timers" size="small">
            {ticket.slaTimers?.length ? ticket.slaTimers.map((timer: SlaTimer) => {
              const percent = Math.min(100, (timer.elapsedHours / timer.targetHours) * 100);
              const status = timer.status === 'BREACHED' ? 'exception' : timer.status === 'WARNING' ? 'active' : 'normal';
              return (
                <div key={timer.id} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Typography.Text strong>{timer.slaDimension}</Typography.Text>
                    <Typography.Text type={timer.status === 'BREACHED' ? 'danger' : undefined}>
                      {timer.elapsedHours.toFixed(1)} / {timer.targetHours}h
                    </Typography.Text>
                  </div>
                  <Progress percent={percent} status={status} size="small" />
                </div>
              );
            }) : <Typography.Text type="secondary">No SLA timers</Typography.Text>}
          </Card>
        </Col>
      </Row>

      <Card style={{ marginTop: 16 }}>
        <Tabs defaultActiveKey="instruments" items={[
          {
            key: 'instruments',
            label: `Instruments (${ticket.instruments?.length ?? 0})`,
            children: <Table dataSource={ticket.instruments ?? []} columns={instrumentColumns} rowKey="id" pagination={false} size="small" />,
          },
          {
            key: 'visits',
            label: `Site Visits (${ticket.siteVisits?.length ?? 0})`,
            children: <Table dataSource={ticket.siteVisits ?? []} columns={visitColumns} rowKey="id" pagination={false} size="small" />,
          },
          {
            key: 'penalties',
            label: 'Penalties',
            children: (ticket.ticketPenalties?.length || penaltyCalculation) ? (
              <>
                {penaltyCalculation && (
                  <div style={{ marginBottom: 12 }}>
                    <Typography.Text strong>Total Penalty: </Typography.Text>
                    <Typography.Text>₹{Number(penaltyCalculation.totalPenaltyAmount ?? 0).toLocaleString()}</Typography.Text>
                    <span style={{ margin: '0 12px' }}>|</span>
                    <Typography.Text strong>Capped Penalty: </Typography.Text>
                    <Typography.Text>₹{Number(penaltyCalculation.cappedPenaltyAmount ?? 0).toLocaleString()}</Typography.Text>
                  </div>
                )}
                <Table
                  dataSource={penaltyCalculation?.items ?? ticket.ticketPenalties?.flatMap((tp: any) => tp.penaltyCalculation?.items ?? [])}
                  columns={penaltyColumns}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </>
            ) : <Typography.Text type="secondary">No penalties</Typography.Text>,
          },
          {
            key: 'events',
            label: `SLA Events (${ticket.slaEventLogs?.length ?? 0})`,
            children: (
              <Timeline
                items={ticket.slaEventLogs?.map((e: any) => ({
                  color: e.eventType === 'BREACHED' ? 'red' : e.eventType === 'WARNING' ? 'orange' : 'blue',
                  children: (
                    <div>
                      <Typography.Text strong>{e.eventType.replace(/_/g, ' ')}</Typography.Text>
                      <br />
                      <Typography.Text type="secondary">{new Date(e.eventTimestamp).toLocaleString()}</Typography.Text>
                      {e.remarks && <><br /><Typography.Text>{e.remarks}</Typography.Text></>}
                    </div>
                  ),
                })) ?? []}
              />
            ),
          },
          {
            key: 'assignments',
            label: `Assignment History (${assignmentHistory.length})`,
            children: assignmentHistory.length ? (
              <Timeline
                items={assignmentHistory.map((h: any) => ({
                  color: 'green',
                  children: (
                    <div>
                      <Typography.Text>
                        {h.unassignedFromName ? `Reassigned from ${h.unassignedFromName} to ` : `Assigned to `}
                        <Typography.Text strong>{h.assignedToName}</Typography.Text>
                      </Typography.Text>
                      <br />
                      <Typography.Text type="secondary">
                        By: {h.changedByName} | {new Date(h.createdAt).toLocaleString()}
                      </Typography.Text>
                      {h.reason && <><br /><Typography.Text type="secondary">{h.reason}</Typography.Text></>}
                    </div>
                  ),
                }))}
              />
            ) : <Typography.Text type="secondary">No assignment history</Typography.Text>,
          },
        ]} />
      </Card>
    </div>
  );
}
