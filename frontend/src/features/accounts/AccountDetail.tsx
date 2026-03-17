import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Button, Space, message, Spin, Tag, Modal, Form, Input, Select, Breadcrumb } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, HomeOutlined, BookOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { parseError } from '../../utils/errorUtils';

const { Option } = Select;

const accountTypeLabels: { [key: string]: string } = {
  'ASSET': 'Tài sản',
  'LIABILITY': 'Nợ phải trả',
  'EQUITY': 'Vốn chủ sở hữu',
  'REVENUE': 'Doanh thu',
  'EXPENSE': 'Chi phí',
};

const AccountDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [account, setAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchAccount();
    fetchAllAccounts();
  }, [id]);

  const fetchAccount = async () => {
    setLoading(true);
    try {
      const response = await api.get(`master/accounts/${id}/`);
      setAccount(response.data);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải thông tin tài khoản.'));
      navigate('/master/accounts');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAccounts = async () => {
    try {
      const response = await api.get('master/accounts/?flat=true');
      setAllAccounts(response.data);
    } catch (error) {
      console.error('Failed to fetch accounts', error);
    }
  };

  const handleDelete = async () => {
    Modal.confirm({
      title: 'Xác nhận xóa tài khoản',
      content: 'Bạn có chắc chắn muốn xóa tài khoản này không? Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await api.delete(`master/accounts/${id}/`);
          message.success('Xóa tài khoản thành công.');
          navigate('/master/accounts');
        } catch (error) {
          message.error(parseError(error, 'Lỗi khi xóa tài khoản.'));
        }
      },
    });
  };

  const handleEdit = () => {
    form.setFieldsValue(account);
    setIsEditModalOpen(true);
  };

  const onEditFinish = async (values: any) => {
    try {
      const response = await api.put(`master/accounts/${id}/`, values);
      setAccount(response.data);
      message.success('Cập nhật tài khoản thành công.');
      setIsEditModalOpen(false);
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi cập nhật tài khoản.'));
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" tip="Đang tải dữ liệu..." />
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
          <HomeOutlined />
        </Breadcrumb.Item>
        <Breadcrumb.Item href="/master/accounts" onClick={(e) => { e.preventDefault(); navigate('/master/accounts'); }}>
          <BookOutlined />
          <span>Danh mục Tài khoản</span>
        </Breadcrumb.Item>
        <Breadcrumb.Item>Chi tiết: {account.code}</Breadcrumb.Item>
      </Breadcrumb>

      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/master/accounts')}>
          Quay lại danh sách
        </Button>
      </div>

      <Card
        title={
          <Space>
            <BookOutlined />
            <span>Thông tin chi tiết tài khoản</span>
          </Space>
        }
        extra={
          <Space>
            <Button type="primary" icon={<EditOutlined />} onClick={handleEdit}>
              Chỉnh sửa
            </Button>
            <Button type="primary" danger icon={<DeleteOutlined />} onClick={handleDelete}>
              Xóa tài khoản
            </Button>
          </Space>
        }
      >
        <Descriptions bordered column={{ xxl: 2, xl: 2, lg: 2, md: 1, sm: 1, xs: 1 }}>
          <Descriptions.Item label="Mã tài khoản" span={1}>
            <b style={{ color: '#1890ff' }}>{account.code}</b>
          </Descriptions.Item>
          <Descriptions.Item label="Tên tài khoản" span={1}>
            {account.name}
          </Descriptions.Item>
          <Descriptions.Item label="Loại tài khoản" span={1}>
            <Tag color="cyan">{accountTypeLabels[account.account_type] || account.account_type}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Tài khoản cha" span={1}>
            {account.parent ? (
              <Button type="link" onClick={() => navigate(`/master/accounts/${account.parent}`)} style={{ padding: 0 }}>
                {allAccounts.find(a => a.id === account.parent)?.code || account.parent} 
                - {allAccounts.find(a => a.id === account.parent)?.name}
              </Button>
            ) : (
              <Tag color="default">Root (Cấp 1)</Tag>
            )}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Modal
        title="Cập nhật tài khoản"
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onEditFinish}>
          <Form.Item name="code" label="Mã tài khoản" rules={[{ required: false }]}>
            <Input placeholder="Để trống để tự động sinh" />
          </Form.Item>
          <Form.Item name="name" label="Tên tài khoản" rules={[{ required: true, message: 'Vui lòng nhập tên tài khoản' }]}>
            <Input placeholder="VD: Tiền mặt tại quỹ" />
          </Form.Item>
          <Form.Item name="account_type" label="Loại tài khoản" rules={[{ required: true, message: 'Vui lòng chọn loại tài khoản' }]}>
            <Select placeholder="Chọn loại tài khoản">
              <Option value="ASSET">Tài sản</Option>
              <Option value="LIABILITY">Nợ phải trả</Option>
              <Option value="EQUITY">Vốn chủ sở hữu</Option>
              <Option value="REVENUE">Doanh thu</Option>
              <Option value="EXPENSE">Chi phí</Option>
            </Select>
          </Form.Item>
          <Form.Item name="parent" label="Tài khoản cha">
            <Select showSearch optionFilterProp="children" allowClear placeholder="Chọn tài khoản cha">
              {allAccounts
                .filter(a => a.id !== account.id) // Không chọn chính nó
                .map(a => <Option key={a.id} value={a.id}>{a.code} - {a.name}</Option>)
              }
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Lưu thay đổi
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AccountDetail;
