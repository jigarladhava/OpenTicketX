'use client';

import { useEffect, useState } from 'react';
import { Table, Button, Card, Typography, Modal, Form, Input, Select, Tag, Space, App, message, List, Popconfirm } from 'antd';
import { PlusOutlined, SearchOutlined, SwapOutlined, UserSwitchOutlined } from '@ant-design/icons';
import { usersApi, vendorsApi } from '@/services/endpoints';
import { User, PaginatedResponse, Vendor } from '@/types';
import { useNavigationStore } from '@/store/navigation';

export default function UsersPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<User> | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [switchingUser, setSwitchingUser] = useState<User | null>(null);
  const [pendingTickets, setPendingTickets] = useState<any[]>([]);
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

  const fetchVendors = async () => {
    try {
      const { data: res } = await vendorsApi.list({ limit: 100 });
      setVendors(res.data);
    } catch {
      messageApi.error('Failed to load vendors');
    }
  };

  useEffect(() => {
    fetchData();
    fetchVendors();
  }, []);

  const handleSave = async (values: any) => {
    try {
      if (editingUser) {
        const updateData: any = { ...values };
        if (!updateData.password) delete updateData.password;
        // Don't send vendorId for existing CONTRACTOR users with assignments
        if (editingUser.contractorUsers?.length && updateData.vendorId) {
          delete updateData.vendorId;
        }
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
    const vendorId = (user.contractorUsers?.length ?? 0) > 0 ? user.contractorUsers?.[0].vendorId : undefined;
    const formValues = {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone || undefined,
      roles: user.roles?.map((r) => r.role) || [],
      userType: user.userType || 'ORGANIZATION',
      vendorId: vendorId,
      isActive: user.isActive !== undefined ? user.isActive : true,
    };
    
    setEditingUser(user);
    setModalOpen(true);
    // Use setTimeout to ensure form values are set after modal renders
    setTimeout(() => {
      form.setFieldsValue(formValues);
    }, 100);
  };

  const handleSwitchContractor = async (user: User) => {
    setSwitchingUser(user);
    try {
      const { data: tickets } = await usersApi.getPendingTickets(user.id);
      setPendingTickets(tickets);
    } catch {
      messageApi.error('Failed to load pending tickets');
    }
    setSwitchModalOpen(true);
  };

  const handleSwitchSubmit = async (newVendorId: string, reassignToUserId?: string) => {
    if (!switchingUser) return;
    try {
      await usersApi.switchContractor(switchingUser.id, { newVendorId, reassignTicketsToUserId: reassignToUserId });
      messageApi.success('User switched to new contractor');
      setSwitchModalOpen(false);
      setSwitchingUser(null);
      setPendingTickets([]);
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to switch contractor');
    }
  };

  const getCurrentVendorName = (user: User) => {
    if (!user.contractorUsers?.length) return '-';
    const cu = user.contractorUsers[0];
    if (cu.vendor?.vendorName) return cu.vendor.vendorName;
    if (cu.vendorId) {
      const localVendor = vendors.find(v => v.id === cu.vendorId);
      if (localVendor) return localVendor.vendorName;
      return `Vendor ID: ${cu.vendorId}`;
    }
    return '-';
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
      title: 'Contractor',
      key: 'contractor',
      render: (_: any, r: User) => {
        if (r.userType !== 'CONTRACTOR') return '-';
        return getCurrentVendorName(r);
      },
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
          {r.userType === 'CONTRACTOR' && r.isActive && (
            <a onClick={() => handleSwitchContractor(r)}>
              <SwapOutlined /> Switch
            </a>
          )}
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
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { value: 'ORGANIZATION', label: 'Organization Employee' },
                { value: 'CONTRACTOR', label: 'Contractor Employee' },
              ]}
            />
          </Form.Item>
          <Form.Item shouldUpdate noStyle>
            {({ getFieldValue }) => (
              getFieldValue('userType') === 'CONTRACTOR' && (
                <>
                  {(editingUser?.contractorUsers?.length ?? 0) > 0 ? (
                    <Form.Item label="Contractor / Vendor">
                      <Input disabled value={editingUser?.contractorUsers?.[0]?.vendor?.vendorName || editingUser?.contractorUsers?.[0]?.vendorId || ''} />
                      <Typography.Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
                        To change contractor, use the "Switch" action in the Actions column.
                      </Typography.Text>
                    </Form.Item>
                  ) : (
                    <Form.Item 
                      name="vendorId" 
                      label="Contractor / Vendor"
                      rules={[{ required: true, message: 'Contractor is required for contractor employees' }]}
                    >
                      <Select
                        placeholder="Select contractor"
                        showSearch
                        filterOption={(input, option) =>
                          (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                        }
                        options={vendors.filter(v => v.vendorType === 'CONTRACTOR').map(v => ({
                          value: v.id,
                          label: v.vendorName,
                        }))}
                      />
                    </Form.Item>
                  )}
                </>
              )
            )}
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

      <Modal
        title={<Space><UserSwitchOutlined /> Switch Contractor</Space>}
        open={switchModalOpen}
        onCancel={() => { setSwitchModalOpen(false); setSwitchingUser(null); setPendingTickets([]); }}
        footer={null}
        width={700}
      >
        {switchingUser && (
          <>
            <Typography.Text strong>User: {switchingUser.firstName} {switchingUser.lastName}</Typography.Text>
            <br /><br />
            
            {pendingTickets.length > 0 && (
              <>
                <Typography.Text type="danger">
                  This user has {pendingTickets.length} pending ticket(s) that must be reassigned:
                </Typography.Text>
                <List
                  size="small"
                  bordered
                  dataSource={pendingTickets}
                  renderItem={(ticket: any) => (
                    <List.Item>
                      <Space direction="vertical" size={0}>
                        <Typography.Text>{ticket.ticketNumber} - {ticket.subject}</Typography.Text>
                        <Typography.Text type="secondary">
                          {ticket.contract?.contractName} | {ticket.siteLocation?.siteName} | Status: {ticket.status}
                        </Typography.Text>
                      </Space>
                    </List.Item>
                  )}
                  style={{ marginBottom: 16, maxHeight: 200, overflow: 'auto' }}
                />
              </>
            )}

            <Form
              layout="vertical"
              onFinish={(values) => handleSwitchSubmit(values.newVendorId, values.reassignToUserId)}
            >
              <Form.Item
                name="newVendorId"
                label="New Contractor"
                rules={[{ required: true, message: 'Please select a contractor' }]}
              >
                <Select
                  placeholder="Select new contractor"
                  showSearch
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                  options={vendors
                    .filter(v => v.vendorType === 'CONTRACTOR' && 
                      v.id !== switchingUser.contractorUsers?.[0]?.vendorId)
                    .map(v => ({
                      value: v.id,
                      label: v.vendorName,
                    }))}
                />
              </Form.Item>

              {pendingTickets.length > 0 && (
                <Form.Item
                  name="reassignToUserId"
                  label="Reassign pending tickets to"
                  rules={[{ required: true, message: 'Please select a user to reassign tickets' }]}
                >
                  <Select
                    placeholder="Select engineer to receive tickets"
                    showSearch
                    filterOption={(input, option) =>
                      (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                    }
                    options={data?.data
                      .filter(u => u.userType === 'CONTRACTOR' && u.isActive && u.id !== switchingUser.id)
                      .map(u => ({
                        value: u.id,
                        label: `${u.firstName} ${u.lastName}`,
                      })) || []}
                  />
                </Form.Item>
              )}

              <Button type="primary" htmlType="submit" block>
                Confirm Switch
              </Button>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}