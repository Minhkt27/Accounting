import React, { useEffect, useState } from 'react';
import { Table, DatePicker, Button, Card, Row, Col, Typography, message, Space } from 'antd';
import api from '../../services/api';
import dayjs from 'dayjs';
import { parseError } from '../../utils/errorUtils';

const { Title, Text } = Typography;

const BalanceSheet: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [asOfDate, setAsOfDate] = useState<dayjs.Dayjs>(dayjs());

  const fetchReport = async () => {
    setLoading(true);
    try {
      const formattedDate = asOfDate.format('YYYY-MM-DD');
      const response = await api.get(`reports/balance-sheet/?as_of_date=${formattedDate}`);
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch balance sheet', error);
      message.error(parseError(error, 'Không thể tải Bảng cân đối kế toán.'));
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
      title: 'Số dư (VNĐ)', 
      dataIndex: 'balance', 
      key: 'balance', 
      align: 'right' as const,
      render: (val: any) => <strong>{Number(val || 0).toLocaleString('vi-VN')}</strong> 
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Space style={{ marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Bảng Cân đối Kế toán</Title>
      </Space>
      
      <Card style={{ marginBottom: 24 }}>
        <Space>
          <Text strong>Tính đến ngày:</Text>
          <DatePicker 
            value={asOfDate} 
            onChange={(date) => date && setAsOfDate(date)} 
            format="DD/MM/YYYY"
            allowClear={false}
          />
          <Button type="primary" onClick={fetchReport}>Truy xuất dữ liệu</Button>
        </Space>
      </Card>

      {data && (
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={12}>
            <Card title={<Text strong style={{ fontSize: 18, color: '#1677ff' }}>TÀI SẢN (ASSETS)</Text>} bordered>
              <Table 
                columns={columns} 
                dataSource={data.assets} 
                rowKey="id" 
                pagination={false} 
                size="small"
                summary={() => (
                  <Table.Summary.Row style={{ backgroundColor: '#fafafa' }}>
                    <Table.Summary.Cell index={0} colSpan={2}>
                      <Text strong style={{ fontSize: 16 }}>TỔNG CỘNG TÀI SẢN</Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <Text strong style={{ fontSize: 16, color: '#1677ff' }}>
                        {Number(data.total_assets || 0).toLocaleString('vi-VN')}
                      </Text>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />
            </Card>
          </Col>

          <Col xs={24} lg={12}>
            <Card title={<Text strong style={{ fontSize: 18, color: '#faad14' }}>NGUỒN VỐN (LIABILITIES & EQUITY)</Text>} bordered>
              <Title level={5}>Nợ Phải Trả</Title>
              <Table 
                columns={columns} 
                dataSource={data.liabilities} 
                rowKey="id" 
                pagination={false} 
                size="small"
                style={{ marginBottom: 16 }}
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={2}><Text strong>Tổng Nợ Phải Trả</Text></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <Text strong>{Number(data.total_liabilities || 0).toLocaleString('vi-VN')}</Text>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />

              <Title level={5}>Vốn Chủ Sở Hữu</Title>
              <Table 
                columns={columns} 
                dataSource={data.equity} 
                rowKey="id" 
                pagination={false} 
                size="small"
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={2}><Text strong>Tổng Vốn Chủ Sở Hữu</Text></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <Text strong>{Number(data.total_equity || 0).toLocaleString('vi-VN')}</Text>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />

              <div style={{ marginTop: 24, padding: '12px 16px', backgroundColor: '#fafafa', borderTop: '2px solid #f0f0f0', display: 'flex', justifyContent: 'space-between' }}>
                <Text strong style={{ fontSize: 16 }}>TỔNG TÀI SẢN = NỢ + VỐN CSH</Text>
                <Text strong style={{ fontSize: 16, color: '#faad14' }}>
                  {Number(data.total_liabilities_and_equity || 0).toLocaleString('vi-VN')}
                </Text>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default BalanceSheet;
