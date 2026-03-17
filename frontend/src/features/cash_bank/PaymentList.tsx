import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Input, message, Modal, Form, Select, DatePicker, InputNumber, Popconfirm } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { matchesSearch } from '../../utils/searchUtils';
import { parseError } from '../../utils/errorUtils';
import dayjs from 'dayjs';

const { Search } = Input;
const { Option } = Select;

interface Payment {
  id: number;
  payment_type: string;
  payment_number: string;
  date: string;
  amount: string;
  method: string;
  description: string;
  partner?: number;
}

const formatCurrency = (amount: any) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0);
};

const PaymentList: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [partners, setPartners] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchPayments();
    fetchPartners();
    fetchAccounts();
  }, []);

  const fetchPayments = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('cash-bank/payments/');
      let fetchedData = response.data;
      
      if (searchStr) {
        fetchedData = fetchedData.filter((p: Payment) => {
          const partnerName = partners.find(part => part.id === p.partner)?.name || '';
          return matchesSearch(p.payment_number, searchStr) || matchesSearch(partnerName, searchStr);
        });
      }
      
      setData(fetchedData);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải danh sách phiếu.'));
    } finally {
      setLoading(false);
    }
  };

  const fetchPartners = async () => {
    const res = await api.get('master/partners/');
    setPartners(res.data);
  };

  const fetchAccounts = async () => {
    const res = await api.get('master/accounts/');
    setAccounts(res.data);
  };

  const handleAdd = () => {
    form.resetFields();
    form.setFieldsValue({
        date: dayjs(),
        payment_type: 'RECEIPT',
        method: 'CASH',
        amount: 0
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`cash-bank/payments/${id}/`);
      message.success('Xóa phiếu thành công.');
      fetchPayments();
    } catch (error) {
      message.error('Lỗi khi xóa phiếu.');
    }
  };

  const onFinish = async (values: any) => {
    const payload = {
      ...values,
      date: values.date.format('YYYY-MM-DD'),
    };

    try {
      await api.post('cash-bank/payments/', payload);
      message.success('Lập phiếu mới thành công. Bút toán đã được tự động sinh.');
      setIsModalOpen(false);
      fetchPayments();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu phiếu thu/chi.'));
    }
  };

  const columns = [
    {
      title: 'Số phiếu',
      dataIndex: 'payment_number',
      key: 'payment_number',
      render: (text: string, record: any) => (
        <Button type="link" onClick={() => navigate(`/sub-ledgers/payments/${record.id}`)} style={{ padding: 0 }}>
          {text}
        </Button>
      ),
    },
    {
      title: 'Đối tượng',
      key: 'partner',
      render: (record: Payment) => {
        const p = partners.find(part => part.id === record.partner);
        return p ? p.name : 'N/A';
      }
    },
    {
      title: 'Loại',
      dataIndex: 'payment_type',
      key: 'payment_type',
      render: (type: string) => <Tag color={type === 'RECEIPT' ? 'green' : 'volcano'}>{type === 'RECEIPT' ? 'Thu Tiền' : 'Chi Tiền'}</Tag>
    },
    {
      title: 'Ngày TT',
      dataIndex: 'date',
      key: 'date',
    },
    {
      title: 'Số Tiền',
      dataIndex: 'amount',
      key: 'amount',
      render: (val: string) => formatCurrency(val),
    },
    {
      title: 'Hình thức',
      dataIndex: 'method',
      key: 'method',
      render: (method: string) => <Tag>{method === 'CASH' ? 'Tiền Mặt' : 'Chuyển Khoản'}</Tag>
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="link" onClick={() => navigate(`/sub-ledgers/payments/${record.id}`)}>Xem</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Sổ Quỹ (Tiền mặt & Ngân hàng)</h2>
        <Space>
          <Search placeholder="Tìm số phiếu hoặc đối tác..." onSearch={fetchPayments} style={{ width: 250 }} allowClear />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Lập Phiếu Thu/Chi</Button>
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
      />

      <Modal
        title="Lập Phiếu Thu/Chi"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Form.Item name="payment_type" label="Loại phiếu" rules={[{ required: true }]}>
              <Select>
                <Option value="RECEIPT">Phiếu Thu</Option>
                <Option value="DISBURSEMENT">Phiếu Chi</Option>
              </Select>
            </Form.Item>
            <Form.Item name="payment_number" label="Số phiếu" rules={[{ required: false }]}>
              <Input placeholder="Mặc định hệ thống tự sinh" />
            </Form.Item>
            <Form.Item name="method" label="Hình thức thanh toán" rules={[{ required: true }]}>
              <Select>
                <Option value="CASH">Tiền mặt</Option>
                <Option value="BANK">Ngân hàng</Option>
              </Select>
            </Form.Item>
            <Form.Item name="date" label="Ngày hạch toán" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </div>
          
          <Form.Item name="partner" label="Đối tượng (KH/NCC/NV)">
            <Select showSearch optionFilterProp="children" allowClear>
                {partners.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}
            </Select>
          </Form.Item>

          <Form.Item name="account" label="Tài khoản đối ứng" rules={[{ required: true, message: 'Vui lòng chọn tài khoản đối ứng' }]}>
            <Select showSearch optionFilterProp="children" placeholder="Chọn tài khoản đối ứng (131, 331, 642...)">
                {accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}
            </Select>
          </Form.Item>
          
          <Form.Item name="amount" label="Số tiền" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
          </Form.Item>

          <Form.Item name="description" label="Diễn giải">
            <Input.TextArea rows={3} placeholder="VD: Thu tiền bán hàng theo HĐ..." />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">Lưu Phiếu</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PaymentList;
