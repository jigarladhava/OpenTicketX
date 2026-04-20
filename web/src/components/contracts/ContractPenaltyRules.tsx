'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Typography, Popconfirm, message, App, Checkbox, Alert, Divider, Collapse } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, InfoCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import { contractsApi } from '@/services/endpoints';

const penaltyCategoryLabels: Record<string, string> = {
  MTTR_DELAY: 'MTTR Delay (Response Time)',
  REPAIR_TIME_DELAY: 'Repair Time Delay',
  REPLACEMENT_TIME_DELAY: 'Replacement Time Delay',
  UPTIME_BELOW_98: 'Uptime Below 98%',
  RESPONSE_TIME_DELAY: 'Response Time Delay',
  DEVICE_FAILURE: 'Device Failure',
  SLA_BREACH: 'SLA Breach',
  COMMUNICATION_FAILURE: 'Communication Failure',
  SPARE_NON_REPLENISHMENT: 'Spare Non-Replenishment',
  CUSTOM: 'Custom (Define Your Own)',
};

const calculationTypes = [
  { label: 'Per Day (Fixed)', value: 'PER_DAY' },
  { label: 'Slab Based (Hourly)', value: 'SLAB_BASED' },
  { label: 'Fixed Amount', value: 'FIXED' },
  { label: 'Percentage of Contract Value', value: 'PERCENTAGE' },
  { label: 'Per Day Per Item', value: 'PER_DAY_PER_ITEM' },
];

interface PenaltySlabUI {
  id?: string;
  fromHours: number;
  toHours: number | null;
  rate: number;
  isPerDayRate: boolean;
}

interface PenaltyRule {
  id?: string;
  penaltyCategory: string;
  customLabel?: string;
  calculationType: string;
  targetHours?: number;
  gracePeriodHours: number;
  workingHoursOnly: boolean;
  countAllHoursAfterBreach: boolean;
  rate: number;
  description: string;
  slabs: PenaltySlabUI[];
}

interface Props {
  contractId: string;
  onClose?: () => void;
}

export default function ContractPenaltyRulesPanel({ contractId, onClose }: Props) {
  const { message: messageApi } = App.useApp();
  const [rules, setRules] = useState<PenaltyRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PenaltyRule | null>(null);
  const [slabs, setSlabs] = useState<PenaltySlabUI[]>([]);
  const [form] = Form.useForm();
  const [advancedMode, setAdvancedMode] = useState(false);

  useEffect(() => {
    fetchRules();
  }, [contractId]);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const { data } = await contractsApi.get(contractId);
      setRules(data.penaltyRules || []);
    } catch {
      messageApi.error('Failed to load penalty rules');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRule = () => {
    setEditingRule(null);
    setAdvancedMode(false);
    // Default MTTR pattern based on your SLA document:
    // "Up to 8 Hours = Minimum ₹2,000" (meaning 4-8h after breach = ₹2000)
    setSlabs([
      { fromHours: 4, toHours: 8, rate: 2000, isPerDayRate: false },
      { fromHours: 8, toHours: 16, rate: 5000, isPerDayRate: false },
      { fromHours: 16, toHours: 24, rate: 10000, isPerDayRate: false },
      { fromHours: 24, toHours: null, rate: 2000, isPerDayRate: true },
    ]);
    form.resetFields();
    form.setFieldsValue({
      penaltyCategory: 'MTTR_DELAY',
      calculationType: 'SLAB_BASED',
      gracePeriodHours: 0,
      targetHours: 4,
      workingHoursOnly: true,
    });
    setModalOpen(true);
  };

  const handleEditRule = (rule: PenaltyRule) => {
    setEditingRule(rule);
    setAdvancedMode(rule.penaltyCategory === 'CUSTOM');
    setSlabs(rule.slabs?.length ? rule.slabs.map(s => ({
      ...s,
      isPerDayRate: s.isPerDayRate ?? false,
    })) : []);
    form.setFieldsValue({
      penaltyCategory: rule.penaltyCategory,
      customLabel: rule.customLabel,
      calculationType: rule.calculationType,
      targetHours: rule.targetHours,
      gracePeriodHours: rule.gracePeriodHours,
      workingHoursOnly: rule.workingHoursOnly ?? false,
      countAllHoursAfterBreach: rule.countAllHoursAfterBreach ?? true,
      rate: rule.rate,
      description: rule.description,
    });
    setModalOpen(true);
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      await contractsApi.deletePenaltyRule(contractId, ruleId);
      messageApi.success('Penalty rule deleted');
      fetchRules();
    } catch {
      messageApi.error('Failed to delete penalty rule');
    }
  };

  const addSlab = () => {
    const lastSlab = slabs[slabs.length - 1];
    const newFromHours = lastSlab?.toHours || 0;
    setSlabs([...slabs, { fromHours: newFromHours, toHours: newFromHours + 8, rate: 2000, isPerDayRate: false }]);
  };

  const updateSlab = (index: number, field: string, value: any) => {
    const updated = [...slabs];
    updated[index] = { ...updated[index], [field]: value };
    setSlabs(updated);
  };

  const removeSlab = (index: number) => {
    if (slabs.length <= 1) {
      messageApi.warning('At least one slab is required');
      return;
    }
    setSlabs(slabs.filter((_, i) => i !== index));
  };

  const handleSaveRule = async (values: any) => {
    try {
      const penaltyCategory = values.penaltyCategory === 'CUSTOM' && values.customLabel ? 'CUSTOM' : values.penaltyCategory;
      
      const payload = {
        penaltyCategory,
        customLabel: values.customLabel,
        calculationType: values.calculationType,
        targetHours: values.targetHours || 0,
        gracePeriodHours: values.gracePeriodHours || 0,
        workingHoursOnly: values.workingHoursOnly || false,
        countAllHoursAfterBreach: values.countAllHoursAfterBreach ?? true,
        rate: values.rate || 0,
        description: values.description || '',
        slabs: slabs.map(s => ({
          fromHours: s.fromHours,
          toHours: s.toHours,
          rate: s.rate,
          isPerDayRate: s.isPerDayRate,
        })),
      };

      if (editingRule?.id) {
        // Update existing rule
        await contractsApi.updatePenaltyRule(contractId, editingRule.id, payload);
        messageApi.success('Penalty rule updated');
      } else {
        // Create new rule via API
        await contractsApi.addPenaltyRule(contractId, payload);
        messageApi.success('Penalty rule created');
      }

      setModalOpen(false);
      fetchRules();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save penalty rule');
    }
  };

  const columns = [
    {
      title: 'Rule',
      key: 'rule',
      render: (_: any, r: PenaltyRule) => (
        <div>
          <Typography.Text strong>{r.customLabel || penaltyCategoryLabels[r.penaltyCategory] || r.penaltyCategory}</Typography.Text>
          {r.targetHours && <Typography.Text type="secondary" style={{ marginLeft: 8 }}>(Target: {r.targetHours}h)</Typography.Text>}
        </div>
      ),
    },
    {
      title: 'Calculation',
      dataIndex: 'calculationType',
      key: 'calculationType',
      render: (t: string) => calculationTypes.find(c => c.value === t)?.label || t,
    },
    {
      title: 'Grace',
      dataIndex: 'gracePeriodHours',
      key: 'gracePeriodHours',
      render: (h: number) => h ? `${h}h` : '-',
    },
    {
      title: 'Working Hrs',
      dataIndex: 'workingHoursOnly',
      key: 'workingHoursOnly',
      render: (v: boolean) => v ? 'Yes' : '-',
    },
    {
      title: 'Slabs',
      key: 'slabs',
      render: (_: any, r: PenaltyRule) => r.slabs?.length || 0,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: PenaltyRule) => (
        <Space>
          <a onClick={() => handleEditRule(r)}><EditOutlined /></a>
          <Popconfirm title="Delete this rule?" onConfirm={() => handleDeleteRule(r.id)}>
            <a><DeleteOutlined /></a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const renderSlabPreview = () => {
    const targetHrs = form.getFieldValue('targetHours') || 4;
    const graceHrs = form.getFieldValue('gracePeriodHours') || 0;
    
    return (
      <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4, marginBottom: 16 }}>
        <Typography.Text strong>Rule Preview:</Typography.Text>
        <div style={{ fontSize: 12, marginTop: 4 }}>
          <div>Target Response Time: <strong>{targetHrs} hours</strong></div>
          <div>Grace Period: <strong>{graceHrs} hours</strong> (no penalty during this time)</div>
          <div style={{ marginTop: 8 }}>
            <strong>Penalty Slabs:</strong>
            <table style={{ width: '100%', marginTop: 4, fontSize: 11 }}>
              <thead>
                <tr><th>Time Range</th><th>Penalty</th></tr>
              </thead>
              <tbody>
                {slabs.map((s, i) => (
                  <tr key={i}>
                    <td>
                      {s.fromHours}h {s.toHours ? `- ${s.toHours}h` : '+ (per day)'} 
                      {s.isPerDayRate && <span style={{ color: '#52c41a' }}> [per day]</span>}
                    </td>
                    <td>₹{s.rate.toLocaleString()}{s.isPerDayRate && '/day'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Text strong>SLA Penalty Rules</Typography.Text>
        <Button size="small" icon={<PlusOutlined />} onClick={handleAddRule}>Add Rule</Button>
      </div>

      <Alert
        message="Define SLA-based penalty rules for this contract. Each rule can have multiple time-based slabs with different penalty amounts."
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <Table
        dataSource={rules}
        columns={columns}
        rowKey="id"
        loading={loading}
        size="small"
        pagination={false}
        locale={{ emptyText: 'No penalty rules defined. Click "Add Rule" to create SLA penalty structure.' }}
      />

      <Modal
        title={editingRule ? 'Edit Penalty Rule' : 'Add SLA Penalty Rule'}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); setSlabs([]); }}
        onOk={() => form.submit()}
        width={800}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSaveRule}>
          <Divider orientation="left">Rule Configuration</Divider>
          
          <Form.Item name="penaltyCategory" label="Penalty Category" rules={[{ required: true }]}>
            <Select 
              options={Object.entries(penaltyCategoryLabels).map(([value, label]) => ({ value, label }))} 
              placeholder="Select category"
              onChange={(v) => setAdvancedMode(v === 'CUSTOM')}
            />
          </Form.Item>

          {advancedMode && (
            <Form.Item name="customLabel" label="Custom Rule Name" rules={[{ required: advancedMode }]}>
              <Input placeholder="e.g., MTTR - 4 Hour Response Time" />
            </Form.Item>
          )}

          <Form.Item name="calculationType" label="Calculation Type" rules={[{ required: true }]}>
            <Select options={calculationTypes} placeholder="Select type" />
          </Form.Item>

          <Divider orientation="left">Time Configuration</Divider>

          <Space style={{ width: '100%' }} size={16}>
            <Form.Item name="targetHours" label="Target Hours (SLA)" style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} min={0} placeholder="e.g., 4 (engineer must respond within 4 hours)" />
            </Form.Item>
            <Form.Item name="gracePeriodHours" label="Grace Period (hrs)" style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} min={0} placeholder="e.g., 0 (no grace period)" />
            </Form.Item>
          </Space>

          <Form.Item name="workingHoursOnly" valuePropName="checked" initialValue={true}>
            <Checkbox>Count only working hours up to Target Hours (exclude weekends & holidays)</Checkbox>
          </Form.Item>

          <Form.Item name="countAllHoursAfterBreach" valuePropName="checked" initialValue={true}>
            <Checkbox>After Target Hours exceeded, count ALL hours (not just working hours) - since contractor has already delayed</Checkbox>
          </Form.Item>

          <Form.Item name="description" label="Description / Clause Reference">
            <Input.TextArea rows={2} placeholder="e.g., Maximum Time To Response (MTTR): Engineer must report within 4 working hours" />
          </Form.Item>

          <Divider orientation="left">Penalty Slabs</Divider>

          {renderSlabPreview()}

          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            <Table
              size="small"
              pagination={false}
              dataSource={slabs.map((slab, i) => ({ ...slab, key: i }))}
              columns={[
                {
                  title: 'From (hrs)',
                  dataIndex: 'fromHours',
                  width: 100,
                  render: (v: number, record: any) => (
                    <InputNumber min={0} value={v} onChange={(val) => updateSlab(record.key, 'fromHours', val)} style={{ width: '100%' }} />
                  ),
                },
                {
                  title: 'To (hrs)',
                  dataIndex: 'toHours',
                  width: 130,
                  render: (v: number | null, record: any) => (
                    v === null ? (
                      <span style={{ color: '#52c41a', fontWeight: 500, fontSize: 12 }}>∞ Per Day</span>
                    ) : (
                      <InputNumber min={0} value={v} onChange={(val) => updateSlab(record.key, 'toHours', val)} style={{ width: '100%' }} placeholder="∞" />
                    )
                  ),
                },
                {
                  title: 'Penalty Amount (₹)',
                  dataIndex: 'rate',
                  width: 140,
                  render: (v: number, record: any) => (
                    <InputNumber min={0} value={v} onChange={(val) => updateSlab(record.key, 'rate', val)} style={{ width: '100%' }} prefix="₹" />
                  ),
                },
                {
                  title: 'Per Day?',
                  dataIndex: 'isPerDayRate',
                  width: 80,
                  render: (v: boolean, record: any) => (
                    <Checkbox checked={v} onChange={(e) => updateSlab(record.key, 'isPerDayRate', e.target.checked)} />
                  ),
                },
                {
                  title: '',
                  width: 50,
                  render: (_: any, record: any) => (
                    <Button type="text" danger size="small" onClick={() => removeSlab(record.key)}>X</Button>
                  ),
                },
              ]}
              rowKey="key"
            />
          </div>

          <Button type="dashed" onClick={addSlab} style={{ width: '100%', marginTop: 8 }}>+ Add Slab</Button>

          <Divider />

          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit">{editingRule ? 'Update Rule' : 'Create Rule'}</Button>
              <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            </Space>
          </Form.Item>

          <Collapse 
            style={{ marginTop: 16 }} 
            items={[{
              key: 'examples',
              label: <span><FileTextOutlined /> Common SLA Patterns from Your Documents</span>,
              children: (
                <div style={{ fontSize: 12 }}>
                  <p><strong>Pattern 1: MTTR - 4 Hour Response (Your SLA document)</strong></p>
                  <ul style={{ marginBottom: 8 }}>
                    <li>Target Hours: <strong>4</strong> (respond within 4 working hours - SLA requirement)</li>
                    <li>Count Working Hours Only: <strong>Yes</strong> (till SLA is met)</li>
                    <li>After breach, count ALL hours: <strong>Yes</strong> (since contractor already delayed)</li>
                    <li>Slabs: 4-8h=₹2000, 8-16h=₹5000, 16-24h=₹10000, 24+ = ₹2000/day</li>
                  </ul>
                  
                  <p><strong>Pattern 2: Repair Time - 24 Hour Resolution</strong></p>
                  <ul style={{ marginBottom: 8 }}>
                    <li>Target Hours: <strong>24</strong> (resolve within 24 working hours)</li>
                    <li>Count Working Hours Only: <strong>Yes</strong></li>
                    <li>After breach, count ALL hours: <strong>Yes</strong></li>
                    <li>Slabs: 24-48h=₹5000, 48-72h=₹10000, 72h+ = ₹2000/day</li>
                  </ul>
                  
                  <p><strong>Pattern 3: Uptime Based (% of Yearly Contract Value)</strong></p>
                  <ul style={{ marginBottom: 0 }}>
                    <li>Category: <strong>UPTIME_BELOW_98</strong></li>
                    <li>Calculation: <strong>Percentage</strong></li>
                    <li>Slabs: 95-98%=2.5%, 90-95%=4%, 85-90%=6%, 80-85%=8%, &lt;80%=10%</li>
                  </ul>
                </div>
              ),
            }]}
          />
        </Form>
      </Modal>
    </div>
  );
}