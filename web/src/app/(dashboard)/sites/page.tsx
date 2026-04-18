'use client';

import { useEffect, useState } from 'react';
import { Table, Input, Button, Card, Typography, Modal, Form, Space, App, Tag, InputNumber } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { sitesApi } from '@/services/endpoints';
import { SiteLocation, PaginatedResponse } from '@/types';
import { useNavigationStore } from '@/store/navigation';

export default function SitesPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<SiteLocation> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<SiteLocation | null>(null);
  const [form] = Form.useForm();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const { data: res } = await sitesApi.list({ page: p, limit: 20, search: s || undefined });
      setData(res);
    } catch { messageApi.error('Failed to load sites'); }
    finally { setLoading(false); finishNavigation(); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values: any) => {
    try {
      if (editingSite) {
        await sitesApi.update(editingSite.id, values);
        messageApi.success('Site updated');
      } else {
        await sitesApi.create(values);
        messageApi.success('Site created');
      }
      setModalOpen(false);
      form.resetFields();
      setEditingSite(null);
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save site');
    }
  };

  const handleEdit = (site: SiteLocation) => {
    setEditingSite(site);
    form.setFieldsValue(site);
    setModalOpen(true);
  };

  const columns = [
    { title: 'Code', dataIndex: 'siteCode', key: 'code' },
    { title: 'Name', dataIndex: 'siteName', key: 'name' },
    { title: 'City', dataIndex: 'city', key: 'city' },
    { title: 'State', dataIndex: 'state', key: 'state' },
    { title: 'Latitude', dataIndex: 'latitude', key: 'latitude' },
    { title: 'Longitude', dataIndex: 'longitude', key: 'longitude' },
    { title: 'Geo Fence (m)', dataIndex: 'geoFenceRadius', key: 'geoFenceRadius' },
    { title: 'Active', dataIndex: 'isActive', key: 'isActive', render: (v: boolean) => <Tag color={v ? 'green' : 'red'}>{v ? 'Active' : 'Inactive'}</Tag> },
    { title: 'Instruments', key: 'instruments', render: (_: any, r: SiteLocation) => r._count?.instruments ?? 0 },
    {
      title: 'Actions', key: 'actions', render: (_: any, r: SiteLocation) => (
        <Space>
          <a onClick={() => handleEdit(r)}>Edit</a>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Sites</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingSite(null); form.resetFields(); setModalOpen(true); }}>Add Site</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Input placeholder="Search sites..." prefix={<SearchOutlined />} allowClear style={{ width: 300 }} onChange={(e) => { setSearch(e.target.value); setPage(1); fetchData(1, e.target.value); }} />
      </Card>
      <Card>
        <Table dataSource={data?.data ?? []} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, total: data?.meta.total ?? 0, pageSize: 20, onChange: (p) => { setPage(p); fetchData(p); } }} size="small" />
      </Card>
      <Modal title={editingSite ? 'Edit Site' : 'New Site'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} width={600}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="siteCode" label="Site Code" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="siteName" label="Site Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="address" label="Address"><Input.TextArea /></Form.Item>
          <Form.Item name="city" label="City"><Input /></Form.Item>
          <Form.Item name="state" label="State"><Input /></Form.Item>
          <Form.Item name="pincode" label="Pincode"><Input /></Form.Item>
          <Form.Item name="latitude" label="Latitude" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="longitude" label="Longitude" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="geoFenceRadius" label="Geo Fence Radius (m)" initialValue={100}><InputNumber style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="contactPerson" label="Contact Person"><Input /></Form.Item>
          <Form.Item name="phone" label="Phone"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
