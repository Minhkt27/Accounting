import React, { useEffect, useState } from 'react';
import { Table, DatePicker, Button, Card, Col, Typography, message, Space } from 'antd';
import api from '../../services/api';
import dayjs from 'dayjs';
import { parseError } from '../../utils/errorUtils';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const IncomeStatement: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('month'), dayjs().endOf('month')]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const start = dateRange[0].format('YYYY-MM-DD');
      const end = dateRange[1].format('YYYY-MM-DD');
      const response = await api.get(`reports/income-statement/?start_date=${start}&end_date=${end}`);
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch income statement', error);
      message.error(parseError(error, 'Không thể tải Báo cáo Kết quả Kinh doanh.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const columns = [
    { title: 'Mã TK', dataIndex: 'code', key: 'code', width: '20%' },
    { title: 'Tên Tài khoản', dataIndex: 'name', key: 'name', width: '50%' },
    { 
      title: 'Số tiền (VNĐ)', 
      dataIndex: 'balance', 
      key: 'balance', 
      align: 'right' as const,
      render: (val: any) => <strong>{Number(val || 0).toLocaleString('vi-VN')}</strong> 
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Space style={{ marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Báo cáo Kết quả Kinh doanh (P&L)</Title>
      </Space>
      
      <Card style={{ marginBottom: 24 }}>
        <Space>
          <Text strong>Kỳ báo cáo:</Text>
          <RangePicker 
            value={dateRange}
            onChange={(dates) => dates && setDateRange([dates[0] as dayjs.Dayjs, dates[1] as dayjs.Dayjs])}
            format="DD/MM/YYYY"
            allowClear={false}
          />
          <Button type="primary" onClick={fetchReport}>Truy xuất dữ liệu</Button>
        </Space>
      </Card>

      {data && (
        <Col xs={24} lg={16} xl={12}>
          <Card bordered>
            <Title level={4} style={{ color: '#1677ff' }}>I. DOANH THU</Title>
            <Table 
              columns={columns} 
              dataSource={data.revenues} 
              rowKey="id" 
              pagination={false} 
              size="small"
              style={{ marginBottom: 24 }}
              summary={() => (
                <Table.Summary.Row style={{ backgroundColor: '#fafafa' }}>
                  <Table.Summary.Cell index={0} colSpan={2}><Text strong>Tổng Doanh Thu</Text></Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">
                    <Text strong style={{ color: '#1677ff' }}>{Number(data.total_revenue || 0).toLocaleString('vi-VN')}</Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />

            <Title level={4} style={{ color: '#f5222d' }}>II. CHI PHÍ</Title>
            <Table 
              columns={columns} 
              dataSource={data.expenses} 
              rowKey="id" 
              pagination={false} 
              size="small"
              summary={() => (
                <Table.Summary.Row style={{ backgroundColor: '#fafafa' }}>
                  <Table.Summary.Cell index={0} colSpan={2}><Text strong>Tổng Chi Phí</Text></Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">
                    <Text strong style={{ color: '#f5222d' }}>{Number(data.total_expense || 0).toLocaleString('vi-VN')}</Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />

            <div style={{ 
              marginTop: 32, 
              padding: '16px 24px', 
              backgroundColor: data.net_income >= 0 ? '#f6ffed' : '#fff1f0', 
              border: `2px solid ${data.net_income >= 0 ? '#b7eb8f' : '#ffa39e'}`,
              borderRadius: 8,
              display: 'flex', 
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <Title level={3} style={{ margin: 0 }}>LỢI NHUẬN RÒNG (NET INCOME)</Title>
              <Title level={2} style={{ margin: 0, color: data.net_income >= 0 ? '#52c41a' : '#f5222d' }}>
                {Number(data.net_income || 0).toLocaleString('vi-VN')} VNĐ
              </Title>
            </div>
          </Card>
        </Col>
      )}
    </div>
  );
};

export default IncomeStatement;
