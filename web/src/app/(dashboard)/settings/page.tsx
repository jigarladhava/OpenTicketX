'use client';

import { useEffect, useState } from 'react';
import { Card, Typography, Descriptions, Table, Button, Modal, Form, Input, InputNumber, Space, App, Tag, Popconfirm, message, Switch } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { slaProfilesApi } from '@/services/endpoints';
import { SLAProfile, PaginatedResponse } from '@/types';
import { useNavigationStore } from '@/store/navigation';

const dimensionColumns = [
  { title: 'Dimension', dataIndex: 'dimensionName', key: 'dimensionName' },
  { title: 'Target (hrs)', dataIndex: 'targetHours', key: 'targetHours' },
  { title: 'Warning %', dataIndex: 'warningPercent', key: 'warningPercent' },
  { title: 'Calculation', dataIndex: 'calculationType', key: 'calculationType' },
];

export default function SettingsPage() {
  const { message: messageApi } = App.useApp();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);
  const [slaProfiles, setSlaProfiles] = useState<SLAProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<SLAProfile | null>(null);
  const [dimensions, setDimensions] = useState<any[]>([]);
  const [form] = Form.useForm();

  useEffect(() => { finishNavigation(); }, [finishNavigation]);

  const fetchSlaProfiles = async () => {
    setLoading(true);
    try {
      const { data: res } = await slaProfilesApi.list({ limit: 100 });
      setSlaProfiles(res.data);
    } catch { messageApi.error('Failed to load SLA profiles'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSlaProfiles(); }, []);

  const handleSave = async (values: any) => {
    try {
      const payload = {
        ...values,
        dimensions: dimensions.map((d, i) => ({ ...d, sortOrder: i + 1 })),
      };
      if (editingProfile) {
        await slaProfilesApi.update(editingProfile.id, payload);
        // Recreate dimensions from the form state to keep persistence simple
        await Promise.all((editingProfile.dimensions || []).map((d: any) => slaProfilesApi.deleteDimension(d.id)));
        await Promise.all(dimensions.map((d: any) =>
          slaProfilesApi.createDimension(editingProfile.id, { ...d, sortOrder: d.sortOrder || dimensions.indexOf(d) + 1 })
        ));
        messageApi.success('SLA Profile updated');
      } else {
        await slaProfilesApi.create(payload);
        messageApi.success('SLA Profile created');
      }
      setModalOpen(false);
      form.resetFields();
      setDimensions([]);
      setEditingProfile(null);
      fetchSlaProfiles();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save SLA profile');
    }
  };

  const handleEdit = (profile: SLAProfile) => {
    setEditingProfile(profile);
    form.setFieldsValue({
      profileName: profile.profileName,
      description: profile.description,
      isActive: profile.isActive,
    });
    setDimensions(profile.dimensions?.map((d: any) => ({ id: d.id, dimensionName: d.dimensionName, targetHours: d.targetHours, warningPercent: d.warningPercent, calculationType: d.calculationType, sortOrder: d.sortOrder })) || []);
    setModalOpen(true);
  };

  const addDimension = () => {
    setDimensions([...dimensions, { dimensionName: '', targetHours: 4, warningPercent: 80, calculationType: 'CALENDAR_HOURS' }]);
  };

  const removeDimension = (index: number) => {
    setDimensions(dimensions.filter((_, i) => i !== index));
  };

  const updateDimension = (index: number, field: string, value: any) => {
    const updated = [...dimensions];
    updated[index] = { ...updated[index], [field]: value };
    setDimensions(updated);
  };

  const slaColumns = [
    { title: 'Profile Name', dataIndex: 'profileName', key: 'profileName' },
    { title: 'Description', dataIndex: 'description', key: 'description', ellipsis: true },
    { title: 'Active', dataIndex: 'isActive', key: 'isActive', render: (v: boolean) => <Tag color={v ? 'green' : 'red'}>{v ? 'Yes' : 'No'}</Tag> },
    { title: 'Dimensions', key: 'dims', render: (_: any, r: SLAProfile) => r.dimensions?.length ?? 0 },
    {
      title: 'Actions', key: 'actions', render: (_: any, r: SLAProfile) => (
        <Space>
          <a onClick={() => handleEdit(r)}><EditOutlined /></a>
          <Popconfirm title="Delete this SLA profile?" onConfirm={async () => {
            try { await slaProfilesApi.update(r.id, { isActive: false } as any); messageApi.success('SLA Profile deactivated'); fetchSlaProfiles(); } catch { messageApi.error('Failed to update'); }
          }}>
            <a><DeleteOutlined /></a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>Settings</Typography.Title>

      <Card title="System Information" style={{ marginBottom: 16 }}>
        <Descriptions column={1}>
          <Descriptions.Item label="System">OpenTicketX — Open-Source Maintenance Ticketing & SLA System</Descriptions.Item>
          <Descriptions.Item label="Version">1.0.0</Descriptions.Item>
          <Descriptions.Item label="API URL">{process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card
        title="SLA Profiles"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingProfile(null); form.resetFields(); setDimensions([]); setModalOpen(true); }}>Add SLA Profile</Button>}
      >
        <Table dataSource={slaProfiles} columns={slaColumns} rowKey="id" loading={loading} size="small" pagination={false} />
      </Card>

      <Modal
        title={editingProfile ? 'Edit SLA Profile' : 'New SLA Profile'}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); setDimensions([]); setEditingProfile(null); }}
        onOk={() => form.submit()}
        width={700}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="profileName" label="Profile Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Description"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="isActive" label="Active" valuePropName="checked" initialValue={true}>
            <Switch />
          </Form.Item>

          <Typography.Text strong>SLA Dimensions</Typography.Text>
          <div style={{ marginBottom: 8 }}>
            {dimensions.map((dim, i) => (
              <Space key={i} style={{ display: 'flex', marginBottom: 8 }} align="start">
                <Input placeholder="Dimension name" value={dim.dimensionName} onChange={(e) => updateDimension(i, 'dimensionName', e.target.value)} style={{ width: 150 }} />
                <InputNumber placeholder="Target hours" value={dim.targetHours} onChange={(v) => updateDimension(i, 'targetHours', v)} style={{ width: 80 }} min={0.1} step={0.5} />
                <InputNumber placeholder="Warning %" value={dim.warningPercent} onChange={(v) => updateDimension(i, 'warningPercent', v)} style={{ width: 80 }} min={1} max={99} />
                <Input placeholder="CALENDAR_HOURS" value={dim.calculationType} onChange={(e) => updateDimension(i, 'calculationType', e.target.value)} style={{ width: 150 }} disabled />
                <Button type="text" danger onClick={() => removeDimension(i)}>X</Button>
              </Space>
            ))}
            <Button type="dashed" onClick={addDimension} style={{ width: '100%' }}>+ Add Dimension</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
