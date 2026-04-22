'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Typography, Popconfirm, message, App, Divider, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons';
import { contractsApi } from '@/services/endpoints';

interface StageDefinition {
  id: string;
  stageKey: string;
  stageName: string;
  description?: string;
  targetHours: number;
  calculationType: string;
  sortOrder: number;
  transitionsFrom?: StageTransition[];
}

interface StageTransition {
  id: string;
  transitionKey: string;
  transitionLabel: string;
  requiresInput: boolean;
  inputLabel?: string;
  fromStage: StageDefinition;
  toStage: StageDefinition;
}

interface Props {
  contractId: string;
}

export default function ContractStagesPanel({ contractId, onClose }: Props) {
  const { message: messageApi } = App.useApp();
  const [stages, setStages] = useState<StageDefinition[]>([]);
  const [transitions, setTransitions] = useState<StageTransition[]>([]);
  const [loading, setLoading] = useState(false);
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [transitionModalOpen, setTransitionModalOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<StageDefinition | null>(null);
  const [editingTransition, setEditingTransition] = useState<StageTransition | null>(null);
  const [form] = Form.useForm();
  const [transitionForm] = Form.useForm();

  useEffect(() => {
    fetchStages();
    fetchTransitions();
  }, [contractId]);

  const fetchStages = async () => {
    setLoading(true);
    try {
      const { data } = await contractsApi.get(contractId);
      const contract = data;
      setStages(contract.stageDefinitions || []);
    } catch {
      messageApi.error('Failed to load stages');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransitions = async () => {
    try {
      const { data } = await fetch(`/api/contracts/${contractId}/stages/transitions`).then(r => r.json());
      setTransitions(data || []);
    } catch {
      messageApi.error('Failed to load transitions');
    }
  };

  const handleAddStage = () => {
    setEditingStage(null);
    form.resetFields();
    form.setFieldsValue({
      targetHours: 4,
      calculationType: 'WORKING_HOURS',
      sortOrder: stages.length,
    });
    setStageModalOpen(true);
  };

  const handleEditStage = (stage: StageDefinition) => {
    setEditingStage(stage);
    form.setFieldsValue({
      stageName: stage.stageName,
      stageKey: stage.stageKey,
      description: stage.description,
      targetHours: stage.targetHours,
      calculationType: stage.calculationType,
      sortOrder: stage.sortOrder,
    });
    setStageModalOpen(true);
  };

  const handleSaveStage = async (values: any) => {
    try {
      const stageKey = values.stageKey || values.stageName.toLowerCase().replace(/\s+/g, '_');
      const payload = {
        stageName: values.stageName,
        stageKey: editingStage?.stageKey || stageKey,
        description: values.description,
        targetHours: Number(values.targetHours),
        calculationType: values.calculationType,
        sortOrder: Number(values.sortOrder) || 0,
      };

      if (editingStage) {
        await fetch(`/api/contracts/${contractId}/stages/${editingStage.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        messageApi.success('Stage updated');
      } else {
        await fetch(`/api/contracts/${contractId}/stages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        messageApi.success('Stage created');
      }
      setStageModalOpen(false);
      fetchStages();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save stage');
    }
  };

  const handleDeleteStage = async (stageId: string) => {
    try {
      await fetch(`/api/contracts/${contractId}/stages/${stageId}`, { method: 'DELETE' });
      messageApi.success('Stage deleted');
      fetchStages();
    } catch {
      messageApi.error('Failed to delete stage');
    }
  };

  const handleAddTransition = () => {
    setEditingTransition(null);
    transitionForm.resetFields();
    setTransitionModalOpen(true);
  };

  const handleSaveTransition = async (values: any) => {
    try {
      const transitionKey = `${values.fromStageId}_to_${values.toStageId}`;
      const payload = {
        fromStageId: values.fromStageId,
        toStageId: values.toStageId,
        transitionLabel: values.transitionLabel,
        transitionKey: editingTransition?.transitionKey || transitionKey,
        requiresInput: values.requiresInput || false,
        inputLabel: values.inputLabel,
      };

      if (editingTransition) {
        await fetch(`/api/contracts/${contractId}/stages/transitions/${editingTransition.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        messageApi.success('Transition updated');
      } else {
        await fetch(`/api/contracts/${contractId}/stages/transitions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        messageApi.success('Transition created');
      }
      setTransitionModalOpen(false);
      fetchTransitions();
    } catch (e: any) {
      messageApi.error(e.response?.data?.message || 'Failed to save transition');
    }
  };

  const handleDeleteTransition = async (transitionId: string) => {
    try {
      await fetch(`/api/contracts/${contractId}/stages/transitions/${transitionId}`, { method: 'DELETE' });
      messageApi.success('Transition deleted');
      fetchTransitions();
    } catch {
      messageApi.error('Failed to delete transition');
    }
  };

  const stageColumns = [
    {
      title: 'Order',
      dataIndex: 'sortOrder',
      key: 'sortOrder',
      width: 60,
    },
    {
      title: 'Stage Name',
      dataIndex: 'stageName',
      key: 'stageName',
    },
    {
      title: 'Key',
      dataIndex: 'stageKey',
      key: 'stageKey',
    },
    {
      title: 'Target',
      dataIndex: 'targetHours',
      key: 'targetHours',
      render: (h: number, r: StageDefinition) => (
        <span>
          {h}h
          {r.calculationType === 'WORKING_HOURS' && ' (working)'}
        </span>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: StageDefinition) => (
        <Space>
          <a onClick={() => handleEditStage(r)}><EditOutlined /></a>
          <Popconfirm title="Delete this stage?" onConfirm={() => handleDeleteStage(r.id)}>
            <a><DeleteOutlined /></a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const transitionColumns = [
    {
      title: 'From',
      key: 'from',
      render: (_: any, r: StageTransition) => r.fromStage?.stageName || '-',
    },
    {
      title: 'To',
      key: 'to',
      render: (_: any, r: StageTransition) => r.toStage?.stageName || '-',
    },
    {
      title: 'Label',
      dataIndex: 'transitionLabel',
      key: 'transitionLabel',
    },
    {
      title: 'Requires Input',
      dataIndex: 'requiresInput',
      key: 'requiresInput',
      render: (v: boolean) => v ? 'Yes' : '-',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: StageTransition) => (
        <Space>
          <Popconfirm title="Delete this transition?" onConfirm={() => handleDeleteTransition(r.id)}>
            <a><DeleteOutlined /></a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Custom Stages & Transitions</Typography.Title>
        <Space>
          <Button icon={<SettingOutlined />} onClick={onClose}>
            Close
          </Button>
        </Space>
      </div>

      <Card title="Stage Definitions" size="small" style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 16 }}>
          <Button size="small" icon={<PlusOutlined />} onClick={handleAddStage}>Add Stage</Button>
        </div>
        <Table
          dataSource={stages}
          columns={stageColumns}
          rowKey="id"
          loading={loading}
          size="small"
          pagination={false}
        />
      </Card>

      <Card title="Stage Transitions" size="small">
        <div style={{ marginBottom: 16 }}>
          <Button size="small" icon={<PlusOutlined />} onClick={handleAddTransition} disabled={stages.length < 2}>
            Add Transition
          </Button>
        </div>
        <Table
          dataSource={transitions}
          columns={transitionColumns}
          rowKey="id"
          size="small"
          pagination={false}
        />
      </Card>

      <Modal
        title={editingStage ? 'Edit Stage' : 'Add Stage'}
        open={stageModalOpen}
        onCancel={() => setStageModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSaveStage}>
          <Form.Item name="stageName" label="Stage Name" rules={[{ required: true }]}>
            <Input placeholder="e.g., Start Repair" />
          </Form.Item>
          <Form.Item name="targetHours" label="Target Hours" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={0} placeholder="e.g., 24" />
          </Form.Item>
          <Form.Item name="calculationType" label="Calculation Type" initialValue="WORKING_HOURS">
            <Select
              options={[
                { label: 'Working Hours (exclude weekends/holidays)', value: 'WORKING_HOURS' },
                { label: 'Calendar Hours (24x7)', value: 'CALENDAR_HOURS' },
              ]}
            />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} placeholder="e.g., Engineer starts repairing the equipment" />
          </Form.Item>
          <Form.Item name="sortOrder" label="Sort Order">
            <InputNumber min={0} />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit">{editingStage ? 'Update' : 'Create'}</Button>
              <Button onClick={() => setStageModalOpen(false)}>Cancel</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingTransition ? 'Edit Transition' : 'Add Transition'}
        open={transitionModalOpen}
        onCancel={() => setTransitionModalOpen(false)}
        footer={null}
      >
        <Form form={transitionForm} layout="vertical" onFinish={handleSaveTransition}>
          <Form.Item name="fromStageId" label="From Stage" rules={[{ required: true }]}>
            <Select
              options={stages.map(s => ({ label: s.stageName, value: s.id }))}
              placeholder="Select stage"
            />
          </Form.Item>
          <Form.Item name="toStageId" label="To Stage" rules={[{ required: true }]}>
            <Select
              options={stages.map(s => ({ label: s.stageName, value: s.id }))}
              placeholder="Select stage"
            />
          </Form.Item>
          <Form.Item name="transitionLabel" label="Transition Label" rules={[{ required: true }]}>
            <Input placeholder="e.g., Start Repair" />
          </Form.Item>
          <Form.Item name="requiresInput" valuePropName="checked" initialValue={false}>
            <Space>
              <input type="checkbox" />
              <span>Requires user input when triggered</span>
            </Space>
          </Form.Item>
          <Form.Item name="inputLabel" label="Input Label (if requires input)">
            <Input placeholder="e.g., Select repair type" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit">{editingTransition ? 'Update' : 'Create'}</Button>
              <Button onClick={() => setTransitionModalOpen(false)}>Cancel</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}