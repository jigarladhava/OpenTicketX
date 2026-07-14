'use client';

import { useEffect, useState } from 'react';
import { Table, Input, Select, Button, Card, Typography, Modal, Form, Space, App, Tag } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { vendorsApi } from '@/services/endpoints';
import { Vendor, PaginatedResponse } from '@/types';
import { useNavigationStore } from '@/store/navigation';

export default function VendorsPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<Vendor> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [form] = Form.useForm();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const { data: res } = await vendorsApi.list({ page: p, limit: 20, search: s || undefined });
      setData(res);
    } catch { messageApi.error('Failed to load vendors'); }
    finally { setLoading(false); finishNavigation(); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (values: any) => {
    // Strip fields not accepted by UpdateVendorDto (e.g. id, status, createdAt, _count)
    const { vendorCode, vendorName, vendorType, contactPerson, phone, email, address, panNumber, gstNumber, bankAccount, ifscCode } = values;
    const payload = { vendorCode, vendorName, vendorType, contactPerson, phone, email, address, panNumber, gstNumber, bankAccount, ifscCode };
    // Remove undefined keys so they don't get sent
    Object.keys(payload).forEach((k) => (payload as any)[k] === undefined && delete (payload as any)[k]);
    try {
      if (editingVendor) {
        await vendorsApi.update(editingVendor.id, payload);
        messageApi.success('Vendor updated');
      } else {
        await vendorsApi.create(payload);
        messageApi.success('Vendor created');
      }
      setModalOpen(false);
      form.resetFields();
      setEditingVendor(null);
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save vendor');
    }
  };

  const handleEdit = (vendor: Vendor) => {
    setEditingVendor(vendor);
    form.setFieldsValue(vendor);
    setModalOpen(true);
  };

  const statusColors: Record<string, string> = { ACTIVE: 'green', INACTIVE: 'default', BLACKLISTED: 'red' };

  const columns = [
    { title: 'Vendor Code', dataIndex: 'vendorCode', key: 'code' },
    { title: 'Vendor Name', dataIndex: 'vendorName', key: 'name' },
    { title: 'Type', dataIndex: 'vendorType', key: 'type', render: (t: string) => <Tag>{t}</Tag> },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={statusColors[s]}>{s}</Tag> },
    { title: 'Contact', dataIndex: 'contactPerson', key: 'contact' },
    { title: 'Phone', dataIndex: 'phone', key: 'phone' },
    { title: 'Contracts', key: 'contracts', render: (_: any, r: Vendor) => r._count?.contracts ?? 0 },
    {
      title: 'Actions', key: 'actions', render: (_: any, r: Vendor) => (
        <Space>
          <a onClick={() => handleEdit(r)}>Edit</a>
          <a onClick={async () => {
            const newStatus = r.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
            await vendorsApi.updateStatus(r.id, newStatus);
            messageApi.success(`Vendor ${newStatus.toLowerCase()}`);
            fetchData();
          }}>{r.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</a>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Vendors</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingVendor(null); form.resetFields(); setModalOpen(true); }}>Add Vendor</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Input placeholder="Search vendors..." prefix={<SearchOutlined />} allowClear style={{ width: 300 }} onChange={(e) => { setSearch(e.target.value); setPage(1); fetchData(1, e.target.value); }} />
      </Card>
      <Card>
        <Table dataSource={data?.data ?? []} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, total: data?.meta.total ?? 0, pageSize: 20, onChange: (p) => { setPage(p); fetchData(p); } }} size="small" />
      </Card>
      <Modal title={editingVendor ? 'Edit Vendor' : 'New Vendor'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} width={600}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="vendorCode" label="Vendor Code" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="vendorName" label="Vendor Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="vendorType" label="Type" rules={[{ required: true }]}><Select options={[{ label: 'Contractor', value: 'CONTRACTOR' }, { label: 'OEM', value: 'OEM' }, { label: 'Supplier', value: 'SUPPLIER' }]} /></Form.Item>
          <Form.Item name="contactPerson" label="Contact Person"><Input /></Form.Item>
          <Form.Item name="phone" label="Phone"><Input /></Form.Item>
          <Form.Item name="email" label="Email"><Input /></Form.Item>
          <Form.Item name="address" label="Address"><Input.TextArea /></Form.Item>
          <Form.Item name="panNumber" label="PAN Number"><Input /></Form.Item>
          <Form.Item name="gstNumber" label="GST Number"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
