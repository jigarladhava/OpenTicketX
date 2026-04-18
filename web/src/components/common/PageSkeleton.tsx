'use client';

import { Skeleton, Card, Row, Col } from 'antd';

interface PageSkeletonProps {
  variant?: 'stats' | 'table' | 'stats-and-table' | 'simple';
  title?: boolean;
}

export default function PageSkeleton({ variant = 'stats-and-table', title = true }: PageSkeletonProps) {
  return (
    <div>
      {title && <Skeleton.Input active style={{ width: 200, height: 32, marginBottom: 24 }} />}
      {['stats', 'stats-and-table'].includes(variant) && (
        <Row gutter={[16, 16]}>
          {[1, 2, 3, 4].map((i) => (
            <Col xs={24} sm={12} lg={6} key={i}>
              <Card>
                <Skeleton active paragraph={{ rows: 1 }} title={{ width: '60%' }} />
              </Card>
            </Col>
          ))}
        </Row>
      )}
      {['table', 'stats-and-table'].includes(variant) && (
        <Card style={{ marginTop: 16 }}>
          <Skeleton active paragraph={{ rows: 8 }} title={{ width: '40%' }} />
        </Card>
      )}
      {variant === 'simple' && (
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} title={{ width: '40%' }} />
        </Card>
      )}
    </div>
  );
}
