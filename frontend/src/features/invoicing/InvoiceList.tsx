import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Input, message, Modal, Form, Select, DatePicker, InputNumber } from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { matchesSearch } from '../../utils/searchUtils';
import dayjs from 'dayjs';
import { parseError } from '../../utils/errorUtils';

const { Search } = Input;
const { Option } = Select;

interface InvoiceLine {
  id?: number;
  description: string;
  account: number;
  amount: number;
  tax_rate: number;
}

interface Invoice {
  id: number;
  invoice_type: string;
  invoice_number: string;
  invoice_date: string;
  status: string;
  total_amount: string;
  tax_amount: string;
  partner?: number;
  lines: InvoiceLine[];
}

const formatCurrency = (amount: any) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0);
};

const InvoiceList: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [partners, setPartners] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchInvoices();
    fetchPartners();
    fetchAccounts();
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      await api.get('users/me/');
    } catch (error) {
      console.error('Failed to fetch user', error);
    }
  };

  const fetchInvoices = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('invoicing/invoices/');
      let fetchedData = response.data;
      
      if (searchStr) {
        fetchedData = fetchedData.filter((inv: Invoice) => {
          const partnerName = partners.find(p => p.id === inv.partner)?.name || '';
          return matchesSearch(inv.invoice_number, searchStr) || matchesSearch(partnerName, searchStr);
        });
      }
      
      setData(fetchedData);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải danh sách hóa đơn.'));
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
    setEditingInvoice(null);
    form.resetFields();
    form.setFieldsValue({
        invoice_date: dayjs(),
        invoice_type: 'SALE',
        lines: [{ description: '', amount: 0, tax_rate: 10 }]
    });
    setIsModalOpen(true);
  };



  const onFinish = async (values: any) => {
    const lines = values.lines || [];
    const total_amount = lines.reduce((sum: number, line: any) => sum + (Number(line.amount) || 0), 0);
    const tax_amount = lines.reduce((sum: number, line: any) => sum + ((Number(line.amount) || 0) * (Number(line.tax_rate) || 0) / 100), 0);

    const payload = {
      ...values,
      invoice_date: values.invoice_date.format('YYYY-MM-DD'),
      total_amount,
      tax_amount,
    };

    try {
      if (editingInvoice) {
        await api.put(`invoicing/invoices/${editingInvoice.id}/`, payload);
        message.success('Cập nhật hóa đơn thành công.');
      } else {
        await api.post('invoicing/invoices/', payload);
        message.success('Tạo hóa đơn mới thành công.');
      }
      setIsModalOpen(false);
      fetchInvoices();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu hóa đơn.'));
    }
  };

  const getStatusTag = (status: string) => {
    switch(status) {
      case 'DRAFT': return <Tag color="orange">Nháp</Tag>;
      case 'POSTED': return <Tag color="green">Đã Duyệt</Tag>;
      case 'VOIDED': return <Tag color="red">Đã Hủy</Tag>;
      default: return <Tag>Unknown</Tag>;
    }
  };



  const linesWatch = Form.useWatch('lines', form);
  const calculatedTotal = (linesWatch || []).reduce((sum: number, line: any) => sum + (Number(line?.amount) || 0), 0);
  const calculatedTax = (linesWatch || []).reduce((sum: number, line: any) => sum + ((Number(line?.amount) || 0) * (Number(line?.tax_rate) || 0) / 100), 0);

  const columns = [
    {
      title: 'Số Hóa Đơn',
      dataIndex: 'invoice_number',
      key: 'invoice_number',
      render: (text: string, record: Invoice) => (
        <Button type="link" onClick={() => navigate(`/sub-ledgers/invoices/${record.id}`)} style={{ padding: 0 }}>
          {text}
        </Button>
      ),
    },
    {
      title: 'Đối tượng',
      key: 'partner',
      render: (record: Invoice) => {
        const p = partners.find(part => part.id === record.partner);
        return p ? p.name : 'N/A';
      }
    },
    {
      title: 'Loại',
      dataIndex: 'invoice_type',
      key: 'invoice_type',
      render: (type: string) => <Tag color={type === 'SALE' ? 'blue' : 'magenta'}>{type === 'SALE' ? 'Bán Ra' : 'Mua Vào'}</Tag>
    },
    {
      title: 'Ngày HĐ',
      dataIndex: 'invoice_date',
      key: 'invoice_date',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => getStatusTag(status),
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: Invoice) => (
        <Space size="middle">
          <Button type="link" onClick={() => navigate(`/sub-ledgers/invoices/${record.id}`)}>Xem</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Danh sách Hóa Đơn (AR / AP)</h2>
        <Space>
          <Search placeholder="Tìm số HĐ hoặc đối tác..." onSearch={fetchInvoices} style={{ width: 250 }} allowClear />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Lập Hóa Đơn Mới</Button>
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
      />

      <Modal
        title={editingInvoice ? "Sửa hóa đơn" : "Lập Hóa Đơn Mới"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        width={800}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Form.Item name="invoice_type" label="Loại hóa đơn" rules={[{ required: true }]}>
              <Select>
                <Option value="SALE">Bán ra</Option>
                <Option value="PURCHASE">Mua vào</Option>
              </Select>
            </Form.Item>
            <Form.Item name="invoice_number" label="Số hóa đơn" rules={[{ required: false }]}>
              <Input placeholder="Mặc định hệ thống tự sinh" />
            </Form.Item>
            <Form.Item name="partner" label="Đối tượng (KH/NCC)" rules={[{ required: true }]}>
              <Select showSearch optionFilterProp="children">
                {partners.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="invoice_date" label="Ngày hóa đơn" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <h3>Chi tiết hàng hóa / dịch vụ</h3>
          <Form.List name="lines">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item
                      {...restField}
                      name={[name, 'description']}
                      rules={[{ required: true, message: 'Nhập mô tả' }]}
                    >
                      <Input placeholder="Mô tả hàng hóa" />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'account']}
                      rules={[{ required: true, message: 'Chọn TK' }]}
                    >
                      <Select placeholder="Tài khoản" style={{ width: 150 }}>
                         {accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}
                      </Select>
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'amount']}
                      rules={[{ required: true, message: 'Nhập tiền' }]}
                    >
                      <InputNumber placeholder="Số tiền" style={{ width: 150 }} />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'tax_rate']}
                      rules={[{ required: true, message: 'Thuế' }]}
                    >
                      <InputNumber placeholder="Thuế %" style={{ width: 80 }} />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} />
                  </Space>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}> Thêm dòng </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <div style={{ background: '#fafafa', padding: '16px', borderRadius: '8px', marginBottom: '16px', border: '1px solid #f0f0f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
               <span>Cộng tiền hàng:</span>
               <b>{formatCurrency(calculatedTotal)}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
               <span>Tiền thuế GTGT:</span>
               <b>{formatCurrency(calculatedTax)}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1em', fontWeight: 'bold', color: '#f5222d', paddingTop: '8px', borderTop: '1px dashed #d9d9d9' }}>
               <span>Tổng cộng thanh toán:</span>
               <span>{formatCurrency(calculatedTotal + calculatedTax)}</span>
            </div>
          </div>

          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">Lưu và Đóng</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default InvoiceList;
