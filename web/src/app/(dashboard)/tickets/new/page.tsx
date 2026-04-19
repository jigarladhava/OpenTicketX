'use client';

import { useEffect, useState } from 'react';
import { Card, Form, Input, Select, Button, Space, Typography, Row, Col, DatePicker, App } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { ticketsApi, contractsApi, vendorsApi, sitesApi } from '@/services/endpoints';
import { useNavigationStore } from '@/store/navigation';
import PageSkeleton from '@/components/common/PageSkeleton';
import dayjs from 'dayjs';

const priorityOptions = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Critical', value: 'CRITICAL' },
];

const failureTypeOptions = [
  { label: 'Device Failure', value: 'DEVICE_FAILURE' },
  { label: 'Communication Failure', value: 'COMMUNICATION_FAILURE' },
  { label: 'Power Failure', value: 'POWER_FAILURE' },
  { label: 'Other', value: 'OTHER' },
];

export default function NewTicketPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const { message: messageApi } = App.useApp();
  const [submitting, setSubmitting] = useState(false);
  const [contracts, setContracts] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [dropdownsLoaded, setDropdownsLoaded] = useState(false);
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [cRes, vRes, sRes] = await Promise.all([
          contractsApi.list({ limit: 100 }),
          vendorsApi.list({ limit: 100 }),
          sitesApi.list({ limit: 100 }),
        ]);
        setContracts(cRes.data?.data ?? cRes.data ?? []);
        setVendors(vRes.data?.data ?? vRes.data ?? []);
        setSites(sRes.data?.data ?? sRes.data ?? []);
      } catch {
        messageApi.error('Failed to load form data');
      } finally {
        setDropdownsLoaded(true);
        finishNavigation();
      }
    };
    loadDropdowns();
  }, []);

  const handleFinish = async (values: any) => {
    setSubmitting(true);
    try {
      const payload = { ...values };
      if (payload.failureTimestamp) {
        payload.failureTimestamp = dayjs(payload.failureTimestamp).toISOString();
      }
      if (!payload.vendorId) delete payload.vendorId;
      if (!payload.siteLocationId) delete payload.siteLocationId;
      if (!payload.assignedFieldEngineerId) delete payload.assignedFieldEngineerId;
      if (!payload.failureType) delete payload.failureType;
      if (!payload.slaProfileId) delete payload.slaProfileId;
      if (!payload.instrumentIds?.length) delete payload.instrumentIds;

      const { data } = await ticketsApi.create(payload);
      messageApi.success('Ticket created');
      router.push(`/tickets/${data.id}`);
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  if (!dropdownsLoaded) {
    return <PageSkeleton variant="simple" />;
  }

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/tickets')} style={{ marginBottom: 16 }}>
        Back to Tickets
      </Button>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>New Ticket</Typography.Title>
      <Card>
        <Form form={form} layout="vertical" onFinish={handleFinish} style={{ maxWidth: 800 }}>
          <Form.Item name="subject" label="Subject" rules={[{ required: true, message: 'Required' }]}>
            <Input placeholder="Brief description of the issue" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={4} placeholder="Detailed description" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="contractId" label="Contract" rules={[{ required: true, message: 'Required' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select contract"
                  options={contracts.map((c) => ({ label: `${c.contractNumber} - ${c.contractName}`, value: c.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="priority" label="Priority" initialValue="MEDIUM">
                <Select options={priorityOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="vendorId" label="Vendor">
                <Select
                  showSearch
                  optionFilterProp="label"
                  allowClear
                  placeholder="Select vendor"
                  options={vendors.map((v) => ({ label: v.vendorName, value: v.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="siteLocationId" label="Site Location">
                <Select
                  showSearch
                  optionFilterProp="label"
                  allowClear
                  placeholder="Select site"
                  options={sites.map((s) => ({ label: `${s.siteName} (${s.siteCode})`, value: s.id }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="failureType" label="Failure Type">
                <Select allowClear placeholder="Select failure type" options={failureTypeOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="failureTimestamp" label="Failure Time">
                <DatePicker showTime style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={submitting}>Create Ticket</Button>
              <Button onClick={() => router.push('/tickets')}>Cancel</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
