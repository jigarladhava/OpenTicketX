'use client';

import { useState, useEffect } from 'react';
import { Modal, Select, Input, Typography, Space, Button, Card, Divider, message, App } from 'antd';

interface StageTransitionOption {
  transitionKey: string;
  transitionLabel: string;
  requiresInput: boolean;
  inputLabel?: string;
  toStage: {
    id: string;
    stageKey: string;
    stageName: string;
    targetHours: number;
    calculationType: string;
  };
}

interface StageSelectionModalProps {
  open: boolean;
  ticketId: string;
  contractId: string;
  currentStage?: string;
  availableTransitions: StageTransitionOption[];
  onSelect: (transitionKey: string, stageKey: string, inputValue?: string) => void;
  onCancel: () => void;
}

export default function StageSelectionModal({
  open,
  ticketId,
  contractId,
  currentStage,
  availableTransitions,
  onSelect,
  onCancel,
}: StageSelectionModalProps) {
  const { message: messageApi } = App.useApp();
  const [selectedTransition, setSelectedTransition] = useState<StageTransitionOption | null>(null);
  const [inputValue, setInputValue] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedTransition(null);
      setInputValue('');
    }
  }, [open]);

  const handleConfirm = async () => {
    if (!selectedTransition) {
      messageApi.warning('Please select an action');
      return;
    }
    setLoading(true);
    try {
      await onSelect(selectedTransition.transitionKey, selectedTransition.toStage.stageKey, inputValue || undefined);
      setSelectedTransition(null);
      setInputValue('');
    } catch (e: any) {
      messageApi.error(e.message || 'Failed to start stage');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedTransition(null);
    setInputValue('');
    onCancel();
  };

  return (
    <Modal
      title="Select Action"
      open={open}
      onCancel={handleCancel}
      footer={null}
      width={500}
    >
      <div style={{ marginBottom: 16 }}>
        <Typography.Text type="secondary">
          Current Stage: <strong>{currentStage || 'Not Started'}</strong>
        </Typography.Text>
      </div>

      <Divider orientation="left">Available Actions</Divider>

      {availableTransitions.length === 0 ? (
        <Typography.Text type="warning">No transitions available from this stage.</Typography.Text>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {availableTransitions.map((transition) => (
            <Card
              key={transition.transitionKey}
              size="small"
              hoverable
              onClick={() => setSelectedTransition(transition)}
              style={{
                cursor: 'pointer',
                borderColor: selectedTransition?.transitionKey === transition.transitionKey ? '#1890ff' : '#d9d9d9',
                background: selectedTransition?.transitionKey === transition.transitionKey ? '#f0f7ff' : 'white',
              }}
            >
              <Typography.Text strong style={{ fontSize: 16 }}>
                {transition.transitionLabel}
              </Typography.Text>
              <br />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Target: <strong>{transition.toStage.targetHours}h</strong>
                {transition.toStage.calculationType === 'WORKING_HOURS' && ' (working hours)'}
              </Typography.Text>
            </Card>
          ))}
        </div>
      )}

      {selectedTransition && selectedTransition.requiresInput && (
        <>
          <Divider orientation="left">Additional Information</Divider>
          <div style={{ marginTop: 16 }}>
            <Typography.Text style={{ marginBottom: 8, display: 'block' }}>
              {selectedTransition.inputLabel || 'Enter details'}
            </Typography.Text>
            <Input
              placeholder="Enter details..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
          </div>
        </>
      )}

      <div style={{ marginTop: 24, textAlign: 'right' }}>
        <Space>
          <Button onClick={handleCancel}>Cancel</Button>
          <Button
            type="primary"
            loading={loading}
            onClick={handleConfirm}
            disabled={!selectedTransition || (selectedTransition.requiresInput && !inputValue)}
          >
            Start Stage
          </Button>
        </Space>
      </div>
    </Modal>
  );
}