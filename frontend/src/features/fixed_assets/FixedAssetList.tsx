import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Input, message, Modal, Form, Select, DatePicker, InputNumber } from 'antd';
import { PlusOutlined, SettingOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { matchesSearch } from '../../utils/searchUtils';
import { parseError } from '../../utils/errorUtils';
import dayjs from 'dayjs';

const { Search } = Input;
const { Option } = Select;

interface FixedAsset {
  id: number;
  asset_code: string;
  name: string;
  purchase_date: string;
  original_cost: string;
  useful_life: number;
  asset_account?: number;
  depreciation_account?: number;
  expense_account?: number;
}

const formatCurrency = (amount: any) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0);
};

import { useAuth } from '../auth/AuthContext';

const FixedAssetList: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isChiefOrAdmin } = useAuth();

  const [accounts, setAccounts] = useState<any[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchAssets();
    fetchAccounts();
  }, []);

  const fetchAssets = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('fixed-assets/assets/');
      const filtered = searchStr
        ? response.data.filter((asset: FixedAsset) => 
            matchesSearch(asset.asset_code, searchStr) || matchesSearch(asset.name, searchStr)
          )
        : response.data;
      setData(filtered);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải danh sách tài sản.'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    const res = await api.get('master/accounts/');
    setAccounts(res.data);
  };

  const handleAdd = () => {

    form.resetFields();
    form.setFieldsValue({
        purchase_date: dayjs(),
        depreciation_method: 'STRAIGHT_LINE',
        useful_life: 36
    });
    setIsModalOpen(true);
  };

  const onFinish = async (values: any) => {
    const payload = {
      ...values,
      purchase_date: values.purchase_date.format('YYYY-MM-DD'),
    };

    try {
      await api.post('fixed-assets/assets/', payload);
      message.success('Thêm mới tài sản thành công.');
      setIsModalOpen(false);
      fetchAssets();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu tài sản.'));
    }
  };

  const columns = [
    {
      title: 'Mã TS',
      dataIndex: 'asset_code',
      key: 'asset_code',
      render: (text: string, record: any) => (
        <Button type="link" onClick={() => navigate(`/sub-ledgers/fixed-assets/${record.id}`)} style={{ padding: 0 }}>
          {text}
        </Button>
      ),
    },
    {
      title: 'Tên Tài Sản',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Ngày Mua',
      dataIndex: 'purchase_date',
      key: 'purchase_date',
    },
    {
      title: 'Nguyên Giá',
      dataIndex: 'original_cost',
      key: 'original_cost',
      render: (val: string) => <strong style={{ color: '#1677ff' }}>{formatCurrency(val)}</strong>,
    },
    {
      title: 'Số tháng sử dụng',
      dataIndex: 'useful_life',
      key: 'useful_life',
      render: (val: number) => <Tag color="cyan">{val} tháng</Tag>,
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
           <Button type="link" onClick={() => navigate(`/sub-ledgers/fixed-assets/${record.id}`)}>Chi tiết</Button>
        </Space>
      ),
    },
  ];

  const handleBulkDepreciate = () => {
    Modal.confirm({
      title: 'Xác nhận khấu hao hàng loạt',
      content: 'Hệ thống sẽ tính toán và trích khấu hao cho toàn bộ tài sản trong kỳ hiện tại. Bạn có chắc chắn?',
      okText: 'Chạy ngay',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          const response = await api.post('fixed-assets/assets/bulk_depreciate/', {
            target_date: dayjs().format('YYYY-MM-DD')
          });
          
          if (response.data.errors && response.data.errors.length > 0) {
            Modal.warning({
              title: 'Hoàn tất với một số cảnh báo',
              content: (
                <div>
                  <p>{response.data.message}</p>
                  <ul>
                    {response.data.errors.map((err: string, idx: number) => <li key={idx} style={{ color: '#ff4d4f' }}>{err}</li>)}
                  </ul>
                </div>
              ),
              width: 500
            });
          } else {
            message.success(response.data.message || 'Giao dịch thành công.');
          }
          fetchAssets();
        } catch (error) {
          message.error(parseError(error, 'Lỗi khi chạy khấu hao hàng loạt.'));
        }
      }
    });
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Quản lý Tài Sản Cố Định</h2>
        <Space>
          <Search placeholder="Tìm theo mã hoặc tên tài sản..." onSearch={fetchAssets} style={{ width: 250 }} allowClear />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Thêm Thẻ Tài Sản</Button>
          {isChiefOrAdmin && <Button icon={<SettingOutlined />} onClick={handleBulkDepreciate}>Khấu Hao Hàng Loạt</Button>}
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
      />

      <Modal
        title="Thêm Thẻ Tài Sản Mới"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        width={700}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Form.Item name="asset_code" label="Mã tài sản" rules={[{ required: false }]}>
              <Input placeholder="Để trống để tự động sinh" />
            </Form.Item>
            <Form.Item name="name" label="Tên tài sản" rules={[{ required: true }]}>
              <Input placeholder="VD: Máy photocopy Fuji" />
            </Form.Item>
            <Form.Item name="purchase_date" label="Ngày mua" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="original_cost" label="Nguyên giá" rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
            </Form.Item>
            <Form.Item name="useful_life" label="Thời gian sử dụng (tháng)" rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="depreciation_method" label="Phương pháp khấu hao" rules={[{ required: true }]}>
               <Select>
                  <Option value="STRAIGHT_LINE">Đường thẳng</Option>
               </Select>
            </Form.Item>
          </div>

          <Form.Item name="asset_account" label="Tài khoản Nguyên giá (VD: 211)" rules={[{ required: true }]}>
             <Select showSearch optionFilterProp="children">
                {accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}
             </Select>
          </Form.Item>
          <Form.Item name="depreciation_account" label="Tài khoản Khấu hao lũy kế (VD: 214)" rules={[{ required: true }]}>
             <Select showSearch optionFilterProp="children">
                {accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}
             </Select>
          </Form.Item>
          <Form.Item name="expense_account" label="Tài khoản Chi phí khấu hao (VD: 642)" rules={[{ required: true }]}>
             <Select showSearch optionFilterProp="children">
                {accounts.map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)}
             </Select>
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">Lưu Thẻ Tài Sản</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default FixedAssetList;
