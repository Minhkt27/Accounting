import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Button, Space, message, Spin, Tag, Modal, Form, Input, Select, DatePicker, Breadcrumb } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, HomeOutlined, PayCircleOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { parseError } from '../../utils/errorUtils';
import dayjs from 'dayjs';

const { Option } = Select;

const PaymentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [partners, setPartners] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchPayment();
    fetchPartners();
    fetchAccounts();
  }, [id]);

  const fetchPayment = async () => {
    setLoading(true);
    try {
      const response = await api.get(`cash-bank/payments/${id}/`);
      setPayment(response.data);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải thông tin phiếu.'));
      navigate('/sub-ledgers/payments');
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

  const handleDelete = async () => {
    Modal.confirm({
      title: 'Xác nhận xóa phiếu',
      okText: 'Xóa',
      okType: 'danger',
      onOk: async () => {
        try {
          await api.delete(`cash-bank/payments/${id}/`);
          message.success('Xóa phiếu thành công.');
          navigate('/sub-ledgers/payments');
        } catch (error) {
          message.error(parseError(error, 'Lỗi khi xóa phiếu.'));
        }
      },
    });
  };

  const handleEdit = () => {
    form.setFieldsValue({
      ...payment,
      payment_date: dayjs(payment.payment_date)
    });
    setIsEditModalOpen(true);
  };

  const onEditFinish = async (values: any) => {
    const payload = { ...values, payment_date: values.payment_date.format('YYYY-MM-DD') };
    try {
      const response = await api.put(`cash-bank/payments/${id}/`, payload);
      setPayment(response.data);
      message.success('Cập nhật thành công.');
      setIsEditModalOpen(false);
    } catch (error) {
      message.error(parseError(error, 'Lỗi cập nhật.'));
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item onClick={() => navigate('/')}><HomeOutlined /></Breadcrumb.Item>
        <Breadcrumb.Item onClick={() => navigate('/sub-ledgers/payments')}>
          <PayCircleOutlined /> <span>Thu/Chi tiền mặt</span>
        </Breadcrumb.Item>
        <Breadcrumb.Item>{payment.payment_number}</Breadcrumb.Item>
      </Breadcrumb>

      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/sub-ledgers/payments')}>Quay lại</Button>
      </Space>

      <Card
        title={<Space><PayCircleOutlined /> <span>Chi tiết phiếu: {payment.payment_number}</span></Space>}
        extra={
          <Space>
            <Button icon={<EditOutlined />} onClick={handleEdit}>Sửa</Button>
            <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>Xóa</Button>
          </Space>
        }
      >
        <Descriptions bordered column={2}>
          <Descriptions.Item label="Số phiếu"><b>{payment.payment_number}</b></Descriptions.Item>
          <Descriptions.Item label="Loại">
            <Tag color={payment.payment_type === 'RECEIPT' ? 'green' : 'orange'}>
              {payment.payment_type === 'RECEIPT' ? 'Phiếu Thu' : 'Phiếu Chi'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Ngày">{dayjs(payment.payment_date).format('DD/MM/YYYY')}</Descriptions.Item>
          <Descriptions.Item label="Đối tượng">
            {partners.find(p => p.id === payment.partner)?.name || payment.partner}
          </Descriptions.Item>
          <Descriptions.Item label="Số tiền">
            <b style={{ color: '#f5222d' }}>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(payment.amount))}</b>
          </Descriptions.Item>
          <Descriptions.Item label="Tài khoản đối ứng">
            {accounts.find(a => a.id === payment.account)?.code} - {accounts.find(a => a.id === payment.account)?.name}
          </Descriptions.Item>
          <Descriptions.Item label="Mô tả" span={2}>{payment.description}</Descriptions.Item>
          {payment.journal_entry && (
            <Descriptions.Item label="Mã bút toán" span={2}><Tag color="purple">JE ID: {payment.journal_entry}</Tag></Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      <Modal title="Sửa phiếu" open={isEditModalOpen} onCancel={() => setIsEditModalOpen(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={onEditFinish}>
            <Form.Item name="payment_type" label="Loại phiếu" rules={[{required: true}]}>
                <Select><Option value="RECEIPT">Phiếu Thu</Option><Option value="PAYMENT">Phiếu Chi</Option></Select>
            </Form.Item>
            <Form.Item name="partner" label="Đối tượng" rules={[{required: true}]}>
                <Select showSearch optionFilterProp="children">{partners.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}</Select>
            </Form.Item>
            <Form.Item name="account" label="Tài khoản đối ứng" rules={[{required: true}]}>
                <Select showSearch optionFilterProp="children">{accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}</Select>
            </Form.Item>
            <Form.Item name="amount" label="Số tiền" rules={[{required: true}]}><Input type="number" /></Form.Item>
            <Form.Item name="payment_date" label="Ngày" rules={[{required: true}]}><DatePicker style={{width:'100%'}}/></Form.Item>
            <Form.Item name="description" label="Ghi chú"><Input.TextArea /></Form.Item>
            <Button type="primary" htmlType="submit" block>Lưu</Button>
        </Form>
      </Modal>
    </div>
  );
};

export default PaymentDetail;
