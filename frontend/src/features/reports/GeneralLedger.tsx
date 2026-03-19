import React, { useEffect, useState } from 'react';
import { Table, DatePicker, Button, Card, Typography, message, Space, Select, Row, Col, Statistic } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import api from '../../services/api';
import dayjs from 'dayjs';
import { parseError } from '../../utils/errorUtils';
import { removeAccents } from '../../utils/searchUtils';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const GeneralLedger: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingAccounts, setFetchingAccounts] = useState(false);
  
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('month'), dayjs().endOf('month')]);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    setFetchingAccounts(true);
    try {
      const response = await api.get('master/accounts/?flat=true');
      setAccounts(response.data);
    } catch (error) {
      console.error('Failed to fetch accounts', error);
      message.error('Không thể tải danh sách tài khoản.');
    } finally {
      setFetchingAccounts(false);
    }
  };

  const fetchReport = async () => {
    if (!selectedAccountId) {
      message.warning('Vui lòng chọn một tài khoản để xem Sổ cái.');
      return;
    }
    
    setLoading(true);
    try {
      const start = dateRange[0].format('YYYY-MM-DD');
      const end = dateRange[1].format('YYYY-MM-DD');
      const response = await api.get(`reports/general-ledger/?account_id=${selectedAccountId}&start_date=${start}&end_date=${end}`);
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch general ledger', error);
      message.error(parseError(error, 'Không thể tải Sổ Cái.'));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: 'Ngày CT', dataIndex: 'date', key: 'date', width: '10%' },
    { title: 'Số CT', dataIndex: 'journal_number', key: 'journal_number', width: '15%' },
    { title: 'Diễn giải', dataIndex: 'description', key: 'description' },
    { 
      title: 'Phát sinh Nợ', 
      dataIndex: 'debit', 
      key: 'debit', 
      align: 'right' as const,
      render: (val: any) => val > 0 ? Number(val).toLocaleString('vi-VN') : '-' 
    },
    { 
      title: 'Phát sinh Có', 
      dataIndex: 'credit', 
      key: 'credit', 
      align: 'right' as const,
      render: (val: any) => val > 0 ? Number(val).toLocaleString('vi-VN') : '-' 
    },
    { 
      title: 'Số dư cuối', 
      dataIndex: 'balance', 
      key: 'balance', 
      align: 'right' as const,
      render: (val: any) => <Text strong>{Number(val || 0).toLocaleString('vi-VN')}</Text> 
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Space style={{ marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Sổ Cái Kế Toán (General Ledger)</Title>
      </Space>
      
      <Card style={{ marginBottom: 24 }}>
        <Space wrap>
          <Text strong>Tài khoản:</Text>
          <Select
            showSearch
            placeholder="Chọn tài khoản"
            loading={fetchingAccounts}
            style={{ width: 300 }}
            value={selectedAccountId}
            onChange={(val) => setSelectedAccountId(val)}
            filterOption={(input, option) => {
              const label = (option?.label as string) || '';
              return removeAccents(label.toLowerCase()).indexOf(removeAccents(input.toLowerCase())) >= 0;
            }}
          >
            {accounts.map(acc => (
              <Option key={acc.id} value={acc.id} label={`${acc.code} - ${acc.name}`}>
                {acc.code} - {acc.name}
              </Option>
            ))}
          </Select>

          <Text strong style={{ marginLeft: 16 }}>Giai đoạn:</Text>
          <RangePicker 
            value={dateRange}
            onChange={(dates) => dates && setDateRange([dates[0] as dayjs.Dayjs, dates[1] as dayjs.Dayjs])}
            format="DD/MM/YYYY"
            allowClear={false}
          />
          <Button type="primary" onClick={fetchReport} loading={loading}>Xem Sổ Cái</Button>
        </Space>
      </Card>

      {data && (
        <Card bordered>
          <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
            <Col span={8}>
              <Statistic 
                title={<Text strong>SỐ DƯ ĐẦU KỲ ({dateRange[0].format('DD/MM/YYYY')})</Text>} 
                value={Number(data.opening_balance)} 
                precision={0} 
                suffix="VNĐ" 
              />
            </Col>
            <Col span={8}>
              <Statistic 
                title={<Text strong style={{ color: '#1677ff' }}>TỔNG PHÁT SINH NỢ</Text>} 
                value={Number(data.total_debit_period)} 
                precision={0} 
                suffix="VNĐ" 
                prefix={<ArrowUpOutlined />} 
                valueStyle={{ color: '#1677ff' }} 
              />
            </Col>
            <Col span={8}>
              <Statistic 
                title={<Text strong style={{ color: '#f5222d' }}>TỔNG PHÁT SINH CÓ</Text>} 
                value={Number(data.total_credit_period)} 
                precision={0} 
                suffix="VNĐ" 
                prefix={<ArrowDownOutlined />} 
                valueStyle={{ color: '#f5222d' }} 
              />
            </Col>
          </Row>

          <Title level={4}>Sổ chi tiết chữ T - Tài khoản {data.account.code} ({data.account.name})</Title>
          <Table 
            columns={columns} 
            dataSource={data.transactions} 
            rowKey={(record, index) => index?.toString() || '0'} 
            pagination={false} 
            size="small"
            summary={() => (
              <Table.Summary.Row style={{ backgroundColor: '#fafafa' }}>
                <Table.Summary.Cell index={0} colSpan={3}><Text strong style={{ fontSize: 16 }}>SỐ DƯ CUỐI KỲ ({dateRange[1].format('DD/MM/YYYY')})</Text></Table.Summary.Cell>
                <Table.Summary.Cell index={1} colSpan={3} align="right">
                  <Text strong style={{ fontSize: 18, color: '#faad14' }}>{Number(data.closing_balance || 0).toLocaleString('vi-VN')} VNĐ</Text>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
        </Card>
      )}
    </div>
  );
};

export default GeneralLedger;
