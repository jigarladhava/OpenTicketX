'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Typography, Popconfirm, message, App, Checkbox, Alert, Divider, Collapse } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, InfoCircleOutlined, FileTextOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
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
  unit: 'HOURS' | 'DAYS' | 'FIXED_HOURS' | 'FIXED_DAYS';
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
  calculationMode: 'HIGHEST' | 'CUMULATIVE';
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
      console.log('fetchRules - raw penaltyRules from API:', JSON.stringify(data.penaltyRules));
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
    const s1: PenaltySlabUI = { fromHours: 4, toHours: 8, rate: 2000, unit: 'HOURS' };
    const s2: PenaltySlabUI = { fromHours: 8, toHours: 16, rate: 5000, unit: 'HOURS' };
    const s3: PenaltySlabUI = { fromHours: 16, toHours: 24, rate: 10000, unit: 'HOURS' };
    const defaultSlabs: PenaltySlabUI[] = [s1, s2, s3];
    console.log('handleAddRule - setting slabs:', JSON.stringify(defaultSlabs));
    setSlabs(defaultSlabs);
    form.resetFields();
    form.setFieldsValue({
      penaltyCategory: 'MTTR_DELAY',
      calculationType: 'SLAB_BASED',
      gracePeriodHours: 0,
      targetHours: 4,
      workingHoursOnly: true,
      countAllHoursAfterBreach: true,
      calculationMode: 'HIGHEST',
    });
    setModalOpen(true);
  };

  const handleEditRule = (rule: PenaltyRule) => {
    setEditingRule(rule);
    setAdvancedMode(rule.penaltyCategory === 'CUSTOM');
    
    const mappedSlabs: PenaltySlabUI[] = (rule.slabs?.length ? rule.slabs : []).map((s: any) => {
      if (!s || typeof s !== 'object') return null;
      return {
        fromHours: typeof s.fromHours === 'number' ? Number(s.fromHours) : 0,
        toHours: typeof s.toHours === 'number' ? Number(s.toHours) : null,
        rate: typeof s.rate === 'number' ? Number(s.rate) : 0,
        unit: (s.unit === 'DAYS' ? 'DAYS' : s.unit === 'FIXED_HOURS' ? 'FIXED_HOURS' : s.unit === 'FIXED_DAYS' ? 'FIXED_DAYS' : 'HOURS') as 'HOURS' | 'DAYS' | 'FIXED_HOURS' | 'FIXED_DAYS',
      };
    }).filter((x): x is PenaltySlabUI => x !== null);
    
    setSlabs(mappedSlabs.length > 0 ? mappedSlabs : []);
    
    form.setFieldsValue({
      penaltyCategory: rule.penaltyCategory,
      customLabel: rule.customLabel,
      calculationType: rule.calculationType,
      targetHours: rule.targetHours,
      gracePeriodHours: rule.gracePeriodHours,
      workingHoursOnly: rule.workingHoursOnly ?? false,
      countAllHoursAfterBreach: rule.countAllHoursAfterBreach ?? true,
      calculationMode: rule.calculationMode || 'HIGHEST',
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
    const newSlab: PenaltySlabUI = { fromHours: newFromHours, toHours: newFromHours + 8, rate: 2000, unit: 'HOURS' };
    console.log('Adding slab:', JSON.stringify(newSlab), 'current slabs:', JSON.stringify(slabs));
    setSlabs([...slabs, newSlab]);
  };

  const updateSlab = (index: number, field: string, value: any) => {
    const updated = [...slabs];
    const slab = updated[index];
    if (!slab || typeof slab !== 'object') {
      return;
    }
    updated[index] = { ...slab, [field]: value };
    setSlabs(updated);
  };

  const removeSlab = (index: number) => {
    if (slabs.length <= 1) {
      messageApi.warning('At least one slab is required');
      return;
    }
    setSlabs(slabs.filter((_, i) => i !== index));
  };

  const moveSlabUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...slabs];
    [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
    setSlabs(updated);
  };

  const moveSlabDown = (index: number) => {
    if (index >= slabs.length - 1) return;
    const updated = [...slabs];
    [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
    setSlabs(updated);
  };

  const handleSaveRule = async (values: any) => {
    try {
      const penaltyCategory = values.penaltyCategory === 'CUSTOM' && values.customLabel ? 'CUSTOM' : values.penaltyCategory;
      
      console.log('BEFORE filter - slabs:', JSON.stringify(slabs));
      console.log('Type of slabs:', typeof slabs, Array.isArray(slabs));
      console.log('slabs.map exists:', typeof slabs.map);
      
      if (!slabs || slabs.length === 0) {
        messageApi.error('Please add at least one penalty slab');
        return;
      }
      
      const validSlabs = slabs.filter(s => 
        s && 
        typeof s.fromHours === 'number' && 
        !isNaN(s.fromHours) &&
        s.fromHours >= 0
      );
      
      console.log('AFTER filter - validSlabs:', JSON.stringify(validSlabs));
      console.log('validSlabs.length:', validSlabs.length);
      
      if (validSlabs.length === 0) {
        messageApi.error('At least one valid penalty slab is required with non-negative fromHours');
        return;
      }

      const mappedSlabs = validSlabs.map(s => {
        console.log('Mapping slab:', JSON.stringify(s));
        let unitVal = s.unit === 'DAYS' ? 'DAYS' : s.unit === 'FIXED_HOURS' ? 'FIXED_HOURS' : s.unit === 'FIXED_DAYS' ? 'FIXED_DAYS' : 'HOURS';
        return {
          fromHours: Number(s.fromHours) || 0,
          toHours: s.toHours != null ? (Number(s.toHours) || null) : null,
          rate: Number(s.rate) || 0,
          unit: unitVal,
        };
      });
      
      console.log('MAPPED slabs:', JSON.stringify(mappedSlabs));

      const payload = {
        penaltyCategory,
        customLabel: values.customLabel,
        calculationType: values.calculationType,
        targetHours: Number(values.targetHours) || 0,
        gracePeriodHours: Number(values.gracePeriodHours) || 0,
        workingHoursOnly: values.workingHoursOnly || false,
        countAllHoursAfterBreach: values.countAllHoursAfterBreach ?? true,
        calculationMode: values.calculationMode || 'HIGHEST',
        rate: Number(values.rate) || 0,
        description: values.description || '',
        slabs: mappedSlabs,
      };
      
      console.log('PAYLOAD:', JSON.stringify(payload, null, 2));
      console.log('API call:', editingRule?.id ? 'update' : 'create');

      if (editingRule?.id) {
        console.log('Calling updatePenaltyRule with:', JSON.stringify(payload, null, 2));
        await contractsApi.updatePenaltyRule(contractId, editingRule.id, payload);
        messageApi.success('Penalty rule updated');
      } else {
        console.log('Calling addPenaltyRule with:', JSON.stringify(payload, null, 2));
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
          <Popconfirm title="Delete this rule?" onConfirm={() => r.id && handleDeleteRule(r.id)}>
            <a><DeleteOutlined /></a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const renderSlabPreview = () => {
    const targetHrs = form.getFieldValue('targetHours') || 4;
    const graceHrs = form.getFieldValue('gracePeriodHours') || 0;
    
    console.log('renderSlabPreview - slabs:', JSON.stringify(slabs));
    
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
                <tr><th>Time Range</th><th>Penalty</th><th>Unit</th></tr>
              </thead>
              <tbody>
                {slabs.map((s, i) => (
                  <tr key={i}>
                    <td>
                      {s.fromHours}{(s.unit === 'DAYS' || s.unit === 'FIXED_DAYS') ? 'd' : 'h'} 
                      {s.toHours != null ? ` - ${s.toHours}${(s.unit === 'DAYS' || s.unit === 'FIXED_DAYS') ? 'd' : 'h'}` : ` - ∞`}
                    </td>
                    <td>
                      ₹{s.rate.toLocaleString()}
                      {s.unit === 'DAYS' ? '/day' : s.unit === 'FIXED_HOURS' ? ' (fixed/hr)' : s.unit === 'FIXED_DAYS' ? ' (fixed/day)' : '/hr'}
                    </td>
                    <td>
                      <span style={{ 
                        color: s.unit === 'DAYS' || s.unit === 'FIXED_DAYS' ? '#52c41a' : s.unit === 'FIXED_HOURS' ? '#1890ff' : '#666',
                        fontSize: 11 
                      }}>
                        {s.unit === 'DAYS' ? 'Per Day' : s.unit === 'FIXED_HOURS' ? 'Fixed/Hr' : s.unit === 'FIXED_DAYS' ? 'Fixed/Day' : 'Per Hour'}
                      </span>
                    </td>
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
            <Checkbox>After Target Hours exceeded, count ALL hours (not just working hours)</Checkbox>
          </Form.Item>

          <Form.Item name="calculationMode" label="Calculation Mode" initialValue="HIGHEST">
            <Select 
              options={[
                { label: 'Single - Use highest applicable slab only', value: 'HIGHEST' },
                { label: 'Cumulative - Add up all applicable slabs', value: 'CUMULATIVE' },
              ]}
              placeholder="Select calculation mode"
            />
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
              dataSource={slabs.map((slab, i) => {
                console.log(`Table row ${i}:`, typeof slab, JSON.stringify(slab));
                return { fromHours: slab.fromHours, toHours: slab.toHours, rate: slab.rate, unit: slab.unit, key: i };
              })}
              columns={[
                {
                  title: 'From',
                  dataIndex: 'fromHours',
                  width: 80,
                  render: (v: number, record: any) => (
                    <InputNumber min={0} value={v} onChange={(val) => updateSlab(record.key, 'fromHours', val)} style={{ width: '100%' }} />
                  ),
                },
                {
                  title: 'To',
                  dataIndex: 'toHours',
                  width: 150,
                  render: (v: number | null, record: any, idx: number) => {
                    const unit = slabs[idx]?.unit || 'HOURS';
                    const unitLabel = unit === 'DAYS' ? 'Per Day' : unit === 'FIXED_HOURS' ? 'Fixed/Hr' : unit === 'FIXED_DAYS' ? 'Fixed/Day' : '';
                    if (v === null) {
                      return (
                        <Space size={4}>
                          <span style={{ color: '#52c41a', fontWeight: 500, fontSize: 12 }}>∞ {unitLabel}</span>
                          <Button type="text" size="small" onClick={() => updateSlab(record.key, 'toHours', (slabs[idx]?.fromHours || 0) + 8)} style={{ padding: 2, height: 20, fontSize: 11 }}>Set Limit</Button>
                        </Space>
                      );
                    }
                    return (
                      <Space size={4}>
                        <InputNumber min={0} value={v} onChange={(val) => updateSlab(record.key, 'toHours', val)} style={{ width: 70 }} placeholder="∞" />
                        <Button type="text" size="small" onClick={() => updateSlab(record.key, 'toHours', null)} style={{ padding: 2, height: 20, fontSize: 11 }} title="Set infinite">∞</Button>
                      </Space>
                    );
                  },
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
                  title: 'Unit',
                  dataIndex: 'unit',
                  width: 110,
                  render: (v: string, record: any) => (
                    <Select
                      size="small"
                      value={v || 'HOURS'}
                      onChange={(val) => updateSlab(record.key, 'unit', val)}
                      options={[
                        { label: 'Per Hr', value: 'HOURS' },
                        { label: 'Per Day', value: 'DAYS' },
                        { label: 'Fixed/Hr', value: 'FIXED_HOURS' },
                        { label: 'Fixed/Day', value: 'FIXED_DAYS' },
                      ]}
                      style={{ width: 80 }}
                    />
                  ),
                },
                {
                  title: 'Order',
                  width: 80,
                  render: (_: any, record: any, idx: number) => (
                    <Space size={4}>
                      <Button type="text" size="small" icon={<ArrowUpOutlined />} onClick={() => moveSlabUp(idx)} disabled={idx === 0} style={{ padding: 4, height: 24 }} />
                      <Button type="text" size="small" icon={<ArrowDownOutlined />} onClick={() => moveSlabDown(idx)} disabled={idx === slabs.length - 1} style={{ padding: 4, height: 24 }} />
                    </Space>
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
                    <li>After breach, count ALL hours: <strong>Yes</strong></li>
                    <li>Calculation Mode: <strong>HIGHEST</strong> (single slab) or <strong>CUMULATIVE</strong> (add up all)</li>
                    <li>Slabs: 4-8h=₹2000, 8-16h=₹5000, 16-24h=₹10000, 1d+ = ₹3000/day</li>
                  </ul>

                  <p><strong>Pattern 2: Cumulative Penalty (Add up all slabs)</strong></p>
                  <ul style={{ marginBottom: 8 }}>
                    <li>Example: Breach is 2 days</li>
                    <li>If 1-2 days=₹3000, 2-3 days=₹2000, 3d+=₹1000/day</li>
                    <li><strong>CUMULATIVE mode:</strong> ₹3000+₹2000+₹1000 = ₹6000 total</li>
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