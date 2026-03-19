import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Button, Space, message, Spin, Modal, Form, Input, Select, DatePicker, Breadcrumb } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, HomeOutlined, PropertySafetyOutlined, CalendarOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { useAuth } from '../auth/AuthContext';
import { parseError } from '../../utils/errorUtils';
import dayjs from 'dayjs';

const { Option } = Select;

const FixedAssetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();
  const { isChiefOrAdmin } = useAuth();

  useEffect(() => {
    fetchAsset();
    fetchAccounts();
  }, [id]);

  const fetchAsset = async () => {
    setLoading(true);
    try {
      const response = await api.get(`fixed-assets/assets/${id}/`);
      setAsset(response.data);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải thông tin tài sản.'));
      navigate('/sub-ledgers/fixed-assets');
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    const res = await api.get('master/accounts/');
    setAccounts(res.data);
  };

  const handleDelete = async () => {
    Modal.confirm({
      title: 'Xác nhận xóa tài sản',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okType: 'danger',
      onOk: async () => {
        try {
          await api.delete(`fixed-assets/assets/${id}/`);
          message.success('Xóa tài sản thành công.');
          navigate('/sub-ledgers/fixed-assets');
        } catch (error) {
          message.error(parseError(error, 'Lỗi khi xóa tài sản.'));
        }
      },
    });
  };

  const handleEdit = () => {
    form.setFieldsValue({
      ...asset,
      purchase_date: dayjs(asset.purchase_date)
    });
    setIsEditModalOpen(true);
  };

  const onEditFinish = async (values: any) => {
    const payload = { ...values, purchase_date: values.purchase_date.format('YYYY-MM-DD') };
    try {
      const response = await api.put(`fixed-assets/assets/${id}/`, payload);
      setAsset(response.data);
      message.success('Cập nhật thành công.');
      setIsEditModalOpen(false);
    } catch (error) {
      message.error(parseError(error, 'Lỗi cập nhật.'));
    }
  };

  const runDepreciation = async () => {
    Modal.confirm({
      title: 'Xác nhận trích khấu hao',
      content: 'Hệ thống sẽ thực hiện trích khấu hao cho tài sản này cho kỳ kế toán hiện tại và sinh bút toán PK (phiếu nháp) tương ứng. Tiếp tục?',
      okText: 'Thực hiện',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          const response = await api.post(`fixed-assets/assets/${id}/run_depreciation/`, { 
            target_date: dayjs().format('YYYY-MM-DD') 
          });
          message.success(response.data.message || 'Trích khấu hao thành công!');
          fetchAsset(); // Refresh data if needed
        } catch (error) {
           message.error(parseError(error, 'Lỗi chạy khấu hao.'));
        }
      }
    });
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;

  const getAccountName = (id: number) => {
    const acc = accounts.find(a => a.id === id);
    return acc ? `${acc.code} - ${acc.name}` : id;
  };

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item onClick={() => navigate('/')}><HomeOutlined /></Breadcrumb.Item>
        <Breadcrumb.Item onClick={() => navigate('/sub-ledgers/fixed-assets')}>
          <PropertySafetyOutlined /> <span>Tài sản cố định</span>
        </Breadcrumb.Item>
        <Breadcrumb.Item>{asset.asset_code}</Breadcrumb.Item>
      </Breadcrumb>

      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/sub-ledgers/fixed-assets')}>Quay lại</Button>
      </Space>

      <Card
        title={<Space><PropertySafetyOutlined /> <span>Chi tiết tài sản: {asset.name}</span></Space>}
        extra={
          <Space>
            <Button type="primary" icon={<CalendarOutlined />} onClick={runDepreciation}>Trích khấu hao</Button>
            <Button icon={<EditOutlined />} onClick={handleEdit}>Sửa</Button>
            {isChiefOrAdmin && <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>Xóa</Button>}
          </Space>
        }
      >
        <Descriptions bordered column={2}>
          <Descriptions.Item label="Mã tài sản"><b>{asset.asset_code}</b></Descriptions.Item>
          <Descriptions.Item label="Tên tài sản">{asset.name}</Descriptions.Item>
          <Descriptions.Item label="Ngày mua">{asset.purchase_date}</Descriptions.Item>
          <Descriptions.Item label="Nguyên giá">
            <b style={{ color: '#f5222d' }}>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(asset.original_cost))}</b>
          </Descriptions.Item>
          <Descriptions.Item label="Thời gian sử dụng">{asset.useful_life} tháng</Descriptions.Item>
          <Descriptions.Item label="Phương pháp">Đường thẳng</Descriptions.Item>
          <Descriptions.Item label="TK Nguyên giá">{getAccountName(asset.asset_account)}</Descriptions.Item>
          <Descriptions.Item label="TK Khấu hao lũy kế">{getAccountName(asset.depreciation_account)}</Descriptions.Item>
          <Descriptions.Item label="TK Chi phí khấu hao">{getAccountName(asset.expense_account)}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Modal title="Sửa tài sản" open={isEditModalOpen} onCancel={() => setIsEditModalOpen(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={onEditFinish}>
           <Form.Item name="asset_code" label="Mã tài sản"><Input placeholder="Tự động sinh nếu để trống"  /></Form.Item>
           <Form.Item name="name" label="Tên tài sản" rules={[{required: true}]}><Input /></Form.Item>
           <Form.Item name="original_cost" label="Nguyên giá" rules={[{required: true}]}><Input type="number" /></Form.Item>
           <Form.Item name="useful_life" label="Thời gian sử dụng (tháng)" rules={[{required: true}]}><Input type="number" /></Form.Item>
           <Form.Item name="purchase_date" label="Ngày mua" rules={[{required: true}]}><DatePicker style={{width:'100%'}}/></Form.Item>
           <Form.Item name="asset_account" label="TK Nguyên giá" rules={[{required: true}]}>
             <Select showSearch optionFilterProp="children">{accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}</Select>
           </Form.Item>
           <Form.Item name="depreciation_account" label="TK Khấu hao" rules={[{required: true}]}>
             <Select showSearch optionFilterProp="children">{accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}</Select>
           </Form.Item>
           <Form.Item name="expense_account" label="TK Chi phí" rules={[{required: true}]}>
             <Select showSearch optionFilterProp="children">{accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}</Select>
           </Form.Item>
           <Button type="primary" htmlType="submit" block>Lưu</Button>
        </Form>
      </Modal>
    </div>
  );
};

export default FixedAssetDetail;
