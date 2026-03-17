import React, { useEffect, useState } from 'react';
import { Table, DatePicker, Space, Button, message, Select, Card, Typography, Statistic, Row, Col } from 'antd';
import { SearchOutlined, BookOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../services/api';
import { removeAccents } from '../../utils/searchUtils';

const { RangePicker } = DatePicker;
const { Option } = Select;
const { Title, Text } = Typography;

interface LedgerLine {
  date: string;
  entry_number: string;
  description: string;
  partner: string | null;
  debit: string;
  credit: string;
}

const formatCurrency = (amount: any) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0);
};

const Ledger: React.FC = () => {
  const [data, setData] = useState<LedgerLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [dates, setDates] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('month'), dayjs()]);
  const [totals, setTotals] = useState({ debit: 0, credit: 0 });

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await api.get('master/accounts/?flat=true');
      setAccounts(response.data);
    } catch (error) {
      message.error("Không thể tải danh sách tài khoản.");
    }
  };

  const fetchLedger = async () => {
    if (!selectedAccount) {
      message.warning("Vui lòng chọn tài khoản để xem sổ cái.");
      return;
    }
    setLoading(true);
    try {
      const response = await api.get('reports/general-ledger/', {
        params: {
          account_id: selectedAccount,
          start_date: dates[0].format('YYYY-MM-DD'),
          end_date: dates[1].format('YYYY-MM-DD'),
        }
      });
      setData(response.data);
      
      const sumLimit = response.data.reduce((acc: any, curr: any) => ({
        debit: acc.debit + Number(curr.debit),
        credit: acc.credit + Number(curr.credit)
      }), { debit: 0, credit: 0 });
      setTotals(sumLimit);

    } catch (error) {
       message.error("Lỗi khi kết xuất Sổ cái chi tiết.");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { 
      title: 'Ngày', 
      dataIndex: 'date', 
      key: 'date', 
      width: 120,
      render: (text: string) => dayjs(text).format('DD/MM/YYYY')
    },
    { 
      title: 'Số Chứng từ', 
      dataIndex: 'entry_number', 
      key: 'entry_number', 
      width: 150,
      render: (text: string) => <Text strong>{text}</Text>
    },
    { 
      title: 'Diễn giải', 
      dataIndex: 'description', 
      key: 'description' 
    },
    { 
      title: 'Đối tượng', 
      dataIndex: 'partner', 
      key: 'partner',
      render: (text: string) => text || '-'
    },
    { 
      title: 'Nợ', 
      dataIndex: 'debit', 
      key: 'debit', 
      render: (val: any) => <span style={{ color: '#cf1322' }}>{val !== "0.0000" ? formatCurrency(val) : '-'}</span>, 
      align: 'right' as const 
    },
    { 
      title: 'Có', 
      dataIndex: 'credit', 
      key: 'credit', 
      render: (val: any) => <span style={{ color: '#3f8600' }}>{val !== "0.0000" ? formatCurrency(val) : '-'}</span>, 
      align: 'right' as const 
    },
  ];

  return (
    <div style={{ padding: '24px', background: '#f5f7fa', minHeight: '100%' }}>
      <Card bordered={false} style={{ marginBottom: 24, borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <Row gutter={24} align="middle">
          <Col span={24} lg={6}>
            <Title level={3} style={{ margin: 0 }}>
              <BookOutlined style={{ marginRight: 8, color: '#1677ff' }} />
              Sổ Cái Chi Tiết
            </Title>
          </Col>
          <Col span={24} lg={18}>
            <Space size="middle" wrap style={{ float: 'right' }}>
              <Select
                showSearch
                placeholder="Chọn tài khoản..."
                style={{ width: 300 }}
                onChange={setSelectedAccount}
                optionFilterProp="children"
                filterOption={(input, option) =>
                  removeAccents((option?.children as unknown as string).toLowerCase()).includes(removeAccents(input.toLowerCase()))
                }
                allowClear
              >
                {accounts.map(acc => (
                  <Option key={acc.id} value={acc.id}>
                    {acc.code} - {acc.name}
                  </Option>
                ))}
              </Select>
              <RangePicker 
                value={dates as any} 
                onChange={(val) => setDates(val as [dayjs.Dayjs, dayjs.Dayjs])} 
                format="DD/MM/YYYY"
              />
              <Button type="primary" icon={<SearchOutlined />} onClick={fetchLedger} loading={loading}>
                Truy vấn
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Row gutter={24} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <Statistic
              title="Tổng Phát sinh Nợ"
              value={totals.debit}
              precision={0}
              valueStyle={{ color: '#cf1322' }}
              suffix="₫"
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <Statistic
              title="Tổng Phát sinh Có"
              value={totals.credit}
              precision={0}
              valueStyle={{ color: '#3f8600' }}
              suffix="₫"
            />
          </Card>
        </Col>
      </Row>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey={(record, index) => `${record.entry_number}-${index}`}
        loading={loading}
        pagination={{ pageSize: 50, showSizeChanger: true }}
        size="middle"
        bordered
        style={{ borderRadius: 12, overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
        locale={{ emptyText: 'Vui lòng chọn tài khoản và nhấn Truy vấn để xem dữ liệu' }}
      />
    </div>
  );
};

export default Ledger;
