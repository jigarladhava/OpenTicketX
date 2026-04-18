'use client';

import { useEffect, useState } from 'react';
import { Table, Input, Select, Button, Card, Typography, Modal, Form, Space, App, Tag } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { instrumentsApi, sitesApi } from '@/services/endpoints';
import { Instrument, SiteLocation, PaginatedResponse } from '@/types';
import { useNavigationStore } from '@/store/navigation';

export default function InstrumentsPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<Instrument> | null>(null);
  const [sites, setSites] = useState<SiteLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [instrumentType, setInstrumentType] = useState<string | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingInstrument, setEditingInstrument] = useState<Instrument | null>(null);
  const [form] = Form.useForm();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, s = search, t = instrumentType) => {
    setLoading(true);
    try {
      const { data: res } = await instrumentsApi.list({
        page: p,
        limit: 20,
        search: s || undefined,
        instrumentType: t || undefined,
      });
      setData(res);
    } catch {
      messageApi.error('Failed to load instruments');
    } finally {
      setLoading(false);
      finishNavigation();
    }
  };

  const fetchSites = async () => {
    try {
      const { data: res } = await sitesApi.list({ limit: 100 });
      setSites(res.data);
    } catch {
      messageApi.error('Failed to load sites');
    }
  };

  useEffect(() => {
    fetchData();
    fetchSites();
  }, []);

  const handleSave = async (values: any) => {
    try {
      if (editingInstrument) {
        await instrumentsApi.update(editingInstrument.id, values);
        messageApi.success('Instrument updated');
      } else {
        await instrumentsApi.create(values);
        messageApi.success('Instrument created');
      }
      setModalOpen(false);
      form.resetFields();
      setEditingInstrument(null);
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save instrument');
    }
  };

  const handleEdit = (instrument: Instrument) => {
    setEditingInstrument(instrument);
    form.setFieldsValue({
      ...instrument,
      installationDate: instrument.installationDate?.split('T')[0],
      warrantyExpiry: instrument.warrantyExpiry?.split('T')[0],
    });
    setModalOpen(true);
  };

  const statusColors: Record<string, string> = {
    ACTIVE: 'green',
    INACTIVE: 'default',
    UNDER_MAINTENANCE: 'orange',
    DECOMMISSIONED: 'red',
  };

  const instrumentTypeOptions = [
    { label: 'PLC', value: 'PLC' },
    { label: 'SCADA', value: 'SCADA' },
    { label: 'DCS', value: 'DCS' },
    { label: 'RTU', value: 'RTU' },
    { label: 'Sensor', value: 'SENSOR' },
    { label: 'Actuator', value: 'ACTUATOR' },
    { label: 'Analyzer', value: 'ANALYZER' },
    { label: 'Flow Meter', value: 'FLOW_METER' },
    { label: 'Other', value: 'OTHER' },
  ];

  const columns = [
    { title: 'Code', dataIndex: 'instrumentCode', key: 'code' },
    { title: 'Name', dataIndex: 'instrumentName', key: 'name' },
    {
      title: 'Type',
      dataIndex: 'instrumentType',
      key: 'type',
      render: (t: string) => <Tag>{t}</Tag>,
    },
    { title: 'Manufacturer', dataIndex: 'manufacturer', key: 'manufacturer' },
    { title: 'Model', dataIndex: 'model', key: 'model' },
    { title: 'Serial No.', dataIndex: 'serialNumber', key: 'serialNumber' },
    {
      title: 'Site Location',
      key: 'siteLocation',
      render: (_: any, r: Instrument) => r.siteLocation?.siteName ?? '-',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s}</Tag>,
    },
    {
      title: 'Warranty Expiry',
      dataIndex: 'warrantyExpiry',
      key: 'warrantyExpiry',
      render: (d: string) => (d ? new Date(d).toLocaleDateString() : '-'),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: Instrument) => (
        <Space>
          <a onClick={() => handleEdit(r)}>Edit</a>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Instruments</Typography.Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingInstrument(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          Add Instrument
        </Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Space>
          <Input
            placeholder="Search instruments..."
            prefix={<SearchOutlined />}
            allowClear
            style={{ width: 300 }}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              fetchData(1, e.target.value);
            }}
          />
          <Select
            placeholder="Instrument Type"
            allowClear
            style={{ width: 200 }}
            options={instrumentTypeOptions}
            onChange={(value) => {
              setInstrumentType(value);
              setPage(1);
              fetchData(1, search, value);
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
        title={editingInstrument ? 'Edit Instrument' : 'New Instrument'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="instrumentCode" label="Instrument Code" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="instrumentName" label="Instrument Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="instrumentType" label="Instrument Type" rules={[{ required: true }]}>
            <Select options={instrumentTypeOptions} />
          </Form.Item>
          <Form.Item name="manufacturer" label="Manufacturer">
            <Input />
          </Form.Item>
          <Form.Item name="model" label="Model">
            <Input />
          </Form.Item>
          <Form.Item name="serialNumber" label="Serial Number">
            <Input />
          </Form.Item>
          <Form.Item name="siteLocationId" label="Site Location" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={sites.map((s) => ({ label: s.siteName, value: s.id }))}
              placeholder="Select site location"
            />
          </Form.Item>
          <Form.Item name="installationDate" label="Installation Date">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="warrantyExpiry" label="Warranty Expiry">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="equipmentCost" label="Equipment Cost">
            <Input type="number" />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
