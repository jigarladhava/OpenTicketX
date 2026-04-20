'use client';

import { useEffect, useState } from 'react';
import { Table, Button, Card, Typography, Modal, Form, Input, Select, Tag, Space, App } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { usersApi } from '@/services/endpoints';
import { User, PaginatedResponse } from '@/types';
import { useNavigationStore } from '@/store/navigation';

export default function UsersPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const { data: res } = await usersApi.list({ page: p, limit: 20, search: s || undefined });
      setData(res);
    } catch {
      messageApi.error('Failed to load users');
    } finally {
      setLoading(false);
      finishNavigation();
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async (values: any) => {
    try {
      if (editingUser) {
        const updateData = { ...values };
        if (!updateData.password) delete updateData.password;
        await usersApi.update(editingUser.id, updateData);
        messageApi.success('User updated');
      } else {
        await usersApi.create(values);
        messageApi.success('User created');
      }
      setModalOpen(false);
      form.resetFields();
      setEditingUser(null);
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save user');
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue({ 
      ...user, 
      roles: user.roles?.map((r) => r.role),
      userType: user.userType || 'ORGANIZATION',
    });
    setModalOpen(true);
  };

  const columns = [
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'First Name', dataIndex: 'firstName', key: 'firstName' },
    { title: 'Last Name', dataIndex: 'lastName', key: 'lastName' },
    { title: 'Phone', dataIndex: 'phone', key: 'phone' },
    {
      title: 'Type',
      dataIndex: 'userType',
      key: 'userType',
      render: (type: string) => <Tag color={type === 'ORGANIZATION' ? 'blue' : 'green'}>{type || 'ORGANIZATION'}</Tag>,
    },
    {
      title: 'Roles',
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: User['roles']) => (
        <Space size={[0, 4]} wrap>
          {roles?.map((r) => <Tag key={r.id} color="purple">{r.role}</Tag>)}
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (active: boolean) => <Tag color={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Tag>,
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v: string) => new Date(v).toLocaleDateString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: User) => (
        <Space>
          <a onClick={() => handleEdit(r)}>Edit</a>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Users</Typography.Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingUser(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          Add User
        </Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Input
          placeholder="Search users..."
          prefix={<SearchOutlined />}
          allowClear
          style={{ width: 300 }}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
            fetchData(1, e.target.value);
          }}
        />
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
        title={editingUser ? 'Edit User' : 'New User'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            rules={editingUser ? [] : [{ required: true, message: 'Password is required' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item name="firstName" label="First Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="lastName" label="Last Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input />
          </Form.Item>
          <Form.Item 
            name="userType" 
            label="User Type" 
            initialValue="ORGANIZATION"
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { value: 'ORGANIZATION', label: 'Organization Employee' },
                { value: 'CONTRACTOR', label: 'Contractor Employee' },
              ]}
            />
          </Form.Item>
          <Form.Item 
            name="roles" 
            label="Roles" 
            rules={[{ required: true, message: 'At least one role is required' }]}
          >
            <Select
              mode="multiple"
              placeholder="Select roles"
              options={[
                { value: 'SUPER_ADMIN', label: 'Super Admin' },
                { value: 'ADMIN', label: 'Admin' },
                { value: 'MANAGER', label: 'Manager' },
                { value: 'FIELD_ENGINEER', label: 'Field Engineer' },
                { value: 'VIEWER', label: 'Viewer' },
              ]}
            />
          </Form.Item>
          <Form.Item name="isActive" label="Status" initialValue={true}>
            <Select
              options={[
                { value: true, label: 'Active' },
                { value: false, label: 'Inactive' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
