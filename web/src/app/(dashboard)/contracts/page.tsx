'use client';

import { useEffect, useState } from 'react';
import { Table, Input, Select, Button, Card, Typography, Modal, Form, Space, App, Tag, Drawer, Tabs, Switch } from 'antd';
import { PlusOutlined, SearchOutlined, SettingOutlined, NodeExpandOutlined } from '@ant-design/icons';
import { contractsApi, vendorsApi, tenderTypesApi, slaProfilesApi } from '@/services/endpoints';
import { Contract, Vendor, TenderType, PaginatedResponse, SLAProfile } from '@/types';
import { useNavigationStore } from '@/store/navigation';
import ContractPenaltyRules from '@/components/contracts/ContractPenaltyRules';
import ContractStagesPanel from '@/components/contracts/ContractStagesPanel';

export default function ContractsPage() {
  const { message: messageApi } = App.useApp();
  const [data, setData] = useState<PaginatedResponse<Contract> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [tenderTypes, setTenderTypes] = useState<TenderType[]>([]);
  const [slaProfiles, setSlaProfiles] = useState<SLAProfile[]>([]);
  const [penaltyRulesDrawer, setPenaltyRulesDrawer] = useState(false);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [stagesDrawer, setStagesDrawer] = useState(false);
  const [contractSettingsTab, setContractSettingsTab] = useState('penalty');
  const [form] = Form.useForm();
  const finishNavigation = useNavigationStore((s) => s.finishNavigation);

  const fetchData = async (p = page, s = search, st = statusFilter) => {
    setLoading(true);
    try {
      const { data: res } = await contractsApi.list({ page: p, limit: 20, search: s || undefined, status: st || undefined });
      setData(res);
    } catch { messageApi.error('Failed to load contracts'); }
    finally { setLoading(false); finishNavigation(); }
  };

  const fetchDropdowns = async () => {
    try {
      const [vRes, tRes, sRes] = await Promise.all([
        vendorsApi.list({ limit: 100 }),
        tenderTypesApi.list({ limit: 100 }),
        slaProfilesApi.list({ limit: 100 }),
      ]);
      setVendors(vRes.data.data);
      setTenderTypes(tRes.data.data);
      setSlaProfiles(sRes.data.data);
    } catch { messageApi.error('Failed to load dropdown data'); }
  };

  useEffect(() => { fetchData(); fetchDropdowns(); }, []);

  const handleSave = async (values: any) => {
    const payload = { ...values };
    const shares = (payload.vendorShares || []).filter((s: any) => s?.vendorId && s?.sharePercent > 0);
    if (shares.length === 0 && !editingContract) {
      delete payload.vendorShares;
    } else {
      payload.vendorShares = shares;
    }
    try {
      if (editingContract) {
        await contractsApi.update(editingContract.id, payload);
        messageApi.success('Contract updated');
      } else {
        await contractsApi.create(payload);
        messageApi.success('Contract created');
      }
      setModalOpen(false);
      form.resetFields();
      setEditingContract(null);
      fetchData();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save contract');
    }
  };

  const handleEdit = (contract: Contract) => {
    setEditingContract(contract);
    form.setFieldsValue({
      ...contract,
      startDate: contract.startDate?.split('T')[0],
      endDate: contract.endDate?.split('T')[0],
    });
    setModalOpen(true);
  };

  const statusColors: Record<string, string> = { DRAFT: 'default', ACTIVE: 'green', EXPIRED: 'orange', TERMINATED: 'red' };

  const columns = [
    { title: 'Contract No.', dataIndex: 'contractNumber', key: 'contractNumber' },
    { title: 'Contract Name', dataIndex: 'contractName', key: 'contractName' },
    {
      title: 'Vendors',
      key: 'vendors',
      render: (_: any, r: Contract) => {
        const shares = r.vendorShares;
        if (shares && shares.length > 0) {
          return (
            <Space direction="vertical" size={0}>
              {shares.map((s) => (
                <Tag key={s.vendorId} color={s.isPrimary ? 'blue' : 'default'}>
                  {s.vendor?.vendorName || s.vendorId} ({s.sharePercent}%)
                </Tag>
              ))}
            </Space>
          );
        }
        return <span>{r.vendor?.vendorName ?? '-'}</span>;
      },
    },
    { title: 'Tender Type', key: 'tenderType', render: (_: any, r: Contract) => r.tenderType?.tenderName ?? '-' },
    { title: 'Start Date', dataIndex: 'startDate', key: 'startDate', render: (d: string) => d ? new Date(d).toLocaleDateString() : '-' },
    { title: 'End Date', dataIndex: 'endDate', key: 'endDate', render: (d: string) => d ? new Date(d).toLocaleDateString() : '-' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={statusColors[s]}>{s}</Tag> },
    {
      title: 'Value (₹)', dataIndex: 'contractValue', key: 'contractValue',
      render: (v: number) => v != null ? `₹${v.toLocaleString('en-IN')}` : '-',
    },
    { title: 'SLA Profile', key: 'slaProfile', render: (_: any, r: Contract) => r.slaProfile?.profileName ?? '-' },
    {
      title: 'Actions', key: 'actions', render: (_: any, r: Contract) => (
        <Space>
          <a onClick={() => handleEdit(r)}>Edit</a>
          <a onClick={() => { setSelectedContractId(r.id); setContractSettingsTab('penalty'); setPenaltyRulesDrawer(true); }}><SettingOutlined /></a>
          <a onClick={() => { setSelectedContractId(r.id); setContractSettingsTab('stages'); setPenaltyRulesDrawer(true); }}><NodeExpandOutlined /></a>
        </Space>
      ),
    },
  ];

  const handleOpenPenaltyRules = (contractId: string) => {
    setSelectedContractId(contractId);
    setPenaltyRulesDrawer(true);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Contracts</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingContract(null); form.resetFields(); setModalOpen(true); }}>Add Contract</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Space>
          <Input placeholder="Search contracts..." prefix={<SearchOutlined />} allowClear style={{ width: 300 }} onChange={(e) => { setSearch(e.target.value); setPage(1); fetchData(1, e.target.value); }} />
          <Select
            placeholder="Filter by status"
            allowClear
            style={{ width: 180 }}
            onChange={(v) => { setStatusFilter(v); setPage(1); fetchData(1, search, v); }}
            options={[
              { label: 'DRAFT', value: 'DRAFT' },
              { label: 'ACTIVE', value: 'ACTIVE' },
              { label: 'EXPIRED', value: 'EXPIRED' },
              { label: 'TERMINATED', value: 'TERMINATED' },
            ]}
          />
        </Space>
      </Card>
      <Card>
        <Table dataSource={data?.data ?? []} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, total: data?.meta.total ?? 0, pageSize: 20, onChange: (p) => { setPage(p); fetchData(p); } }} size="small" />
      </Card>
      <Modal title={editingContract ? 'Edit Contract' : 'New Contract'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} width={600}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="contractNumber" label="Contract Number" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="contractName" label="Contract Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="vendorId" label="Primary Vendor" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={vendors.map(v => ({ label: v.vendorName, value: v.id }))} placeholder="Select primary vendor" />
          </Form.Item>

          <Form.Item label="Vendor Split (optional)">
            <Form.List name="vendorShares">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                      <Form.Item {...restField} name={[name, 'vendorId']} rules={[{ required: true, message: 'Select vendor' }]} style={{ marginBottom: 0 }}>
                        <Select showSearch optionFilterProp="label" placeholder="Vendor" style={{ width: 180 }} options={vendors.map(v => ({ label: v.vendorName, value: v.id }))} />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'sharePercent']} rules={[{ required: true, message: 'Share %' }]} style={{ marginBottom: 0 }}>
                        <Input type="number" min={0} max={100} placeholder="%" style={{ width: 80 }} />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'isPrimary']} valuePropName="checked" style={{ marginBottom: 0 }}>
                        <Switch checkedChildren="Primary" unCheckedChildren="Primary" />
                      </Form.Item>
                      <Button type="text" danger onClick={() => remove(name)}>Remove</Button>
                    </Space>
                  ))}
                  <Button type="dashed" onClick={() => add({ sharePercent: 50, isPrimary: false })} block>Add Vendor Share</Button>
                </>
              )}
            </Form.List>
          </Form.Item>
          <Form.Item name="tenderTypeId" label="Tender Type" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={tenderTypes.map(t => ({ label: t.tenderName, value: t.id }))} placeholder="Select tender type" />
          </Form.Item>
          <Form.Item name="startDate" label="Start Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="endDate" label="End Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="contractValue" label="Contract Value (₹)" rules={[{ required: true }]}><Input type="number" min={0} /></Form.Item>
          <Form.Item name="slaProfileId" label="SLA Profile">
            <Select showSearch optionFilterProp="label" options={slaProfiles.map(s => ({ label: s.profileName, value: s.id }))} placeholder="Select SLA profile (optional)" allowClear />
          </Form.Item>
          <Form.Item name="maxPenaltyCapPercent" label="Max Penalty Cap (%)"><Input type="number" min={0} max={100} placeholder="e.g. 10" /></Form.Item>
          <Form.Item name="status" label="Status" rules={[{ required: true }]}>
            <Select options={[
              { label: 'DRAFT', value: 'DRAFT' },
              { label: 'ACTIVE', value: 'ACTIVE' },
              { label: 'EXPIRED', value: 'EXPIRED' },
              { label: 'TERMINATED', value: 'TERMINATED' },
            ]} />
          </Form.Item>
          <Form.Item name="description" label="Description"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Contract Settings"
        placement="right"
        width={700}
        open={penaltyRulesDrawer}
        onClose={() => { setPenaltyRulesDrawer(false); setSelectedContractId(null); }}
      >
        {selectedContractId && (
          <Tabs
            activeKey={contractSettingsTab}
            onChange={setContractSettingsTab}
            items={[
              { key: 'penalty', label: 'Penalty Rules', children: <ContractPenaltyRules contractId={selectedContractId} /> },
              { key: 'stages', label: 'Custom Stages', children: <ContractStagesPanel contractId={selectedContractId} /> },
            ]}
          />
        )}
      </Drawer>
    </div>
  );
}
