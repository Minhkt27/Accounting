import React, { useEffect, useState } from 'react';
import { Table, DatePicker, Space, Button, message, Alert } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../services/api';

const { RangePicker } = DatePicker;

interface TrialBalanceLine {
  account_id: number;
  account_code: string;
  account_name: string;
  debit: number;
  credit: number;
  balance_debit: number;
  balance_credit: number;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const TrialBalance: React.FC = () => {
  const [data, setData] = useState<TrialBalanceLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [dates, setDates] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('year'), dayjs()]);
  const [summary, setSummary] = useState<{ total_debit: number, total_credit: number, is_balanced: boolean } | null>(null);

  useEffect(() => {
    fetchReport();
  }, [dates]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const response = await api.get('reports/trial-balance/', {
        params: {
          start_date: dates[0].format('YYYY-MM-DD'),
          end_date: dates[1].format('YYYY-MM-DD'),
        }
      });
      setData(response.data.data);
      setSummary(response.data.summary);
    } catch (error) {
       message.error("Lỗi khi kết xuất Bảng Cân đối phát sinh.");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: 'Tài khoản', dataIndex: 'account_code', key: 'account_code', width: 100 },
    { title: 'Tên Tài khoản', dataIndex: 'account_name', key: 'account_name' },
    { title: 'Phát sinh Nợ', dataIndex: 'debit', key: 'debit', render: formatCurrency, align: 'right' as const },
    { title: 'Phát sinh Có', dataIndex: 'credit', key: 'credit', render: formatCurrency, align: 'right' as const },
    { title: 'Dư Nợ', dataIndex: 'balance_debit', key: 'balance_debit', render: formatCurrency, align: 'right' as const },
    { title: 'Dư Có', dataIndex: 'balance_credit', key: 'balance_credit', render: formatCurrency, align: 'right' as const },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Bảng Cân Đối Phát Sinh Các Tài Khoản </h2>
        <Space>
          <RangePicker 
            value={dates as any} 
            onChange={(val) => setDates(val as [dayjs.Dayjs, dayjs.Dayjs])} 
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={fetchReport}>Truy vấn</Button>
        </Space>
      </div>

      {summary && (
        <Alert
          message={`Tổng Nợ: ${formatCurrency(summary.total_debit)} | Tổng Có: ${formatCurrency(summary.total_credit)}`}
          description={summary.is_balanced ? "Dữ liệu cân bằng hợp lệ." : "Cảnh báo LỆCH SỔ! Kiểm tra lại bút toán hệ thống..."}
          type={summary.is_balanced ? "success" : "error"}
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="account_id" 
        loading={loading}
        pagination={{ pageSize: 50 }}
        size="small"
        bordered
      />
    </div>
  );
};

export default TrialBalance;
