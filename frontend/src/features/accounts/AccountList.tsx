import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Modal, Form, Input, Select, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { matchesSearch, removeAccents } from '../../utils/searchUtils';
import { parseError } from '../../utils/errorUtils';

const { Option } = Select;
const { Search } = Input;

interface Account {
  id: number;
  code: string;
  name: string;
  account_type: string;
  parent?: number;
  children?: Account[];
}

const AccountList: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [allAccounts, setAllAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchAccounts();
    fetchAllAccounts();
  }, []);

  const cleanTreeData = (items: any[]): any[] => {
    return items.map(item => {
      const newItem = { ...item };
      if (newItem.children) {
        if (newItem.children.length === 0) {
          delete newItem.children;
        } else {
          newItem.children = cleanTreeData(newItem.children);
        }
      }
      return newItem;
    });
  };

  const fetchAccounts = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('master/accounts/');
      if (searchStr) {
        // Nếu có search, ta dùng allAccounts để filter phẳng (dễ tìm hơn trong cây)
        const flatResponse = await api.get('master/accounts/?flat=true');
        const filtered = flatResponse.data.filter((acc: Account) => 
          matchesSearch(acc.code, searchStr) || matchesSearch(acc.name, searchStr)
        );
        setData(filtered);
      } else {
        setData(cleanTreeData(response.data));
      }
    } catch (error) {
      console.error('Failed to fetch accounts', error);
      message.error(parseError(error, 'Không thể tải danh sách tài khoản.'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAccounts = async () => {
    try {
      const response = await api.get('master/accounts/?flat=true');
      setAllAccounts(response.data);
    } catch (error) {
      console.error('Failed to fetch all accounts', error);
    }
  };


  const handleAdd = () => {
    setEditingAccount(null);
    form.resetFields();
    setIsModalOpen(true);
    fetchAllAccounts();
  };

  const handleCancel = () => {
    setIsModalOpen(false);
  };

  const onFinish = async (values: any) => {
    try {
      if (editingAccount) {
        await api.put(`master/accounts/${editingAccount.id}/`, values);
        message.success('Cập nhật tài khoản thành công.');
      } else {
        await api.post('master/accounts/', values);
        message.success('Thêm tài khoản thành công.');
      }
      setIsModalOpen(false);
      fetchAccounts();
      fetchAllAccounts();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu tài khoản.'));
    }
  };

  const accountTypeLabels: { [key: string]: string } = {
    'ASSET': 'Tài sản',
    'LIABILITY': 'Nợ phải trả',
    'EQUITY': 'Vốn chủ sở hữu',
    'REVENUE': 'Doanh thu',
    'EXPENSE': 'Chi phí',
  };

  const columns = [
    {
      title: 'Mã tài khoản',
      dataIndex: 'code',
      key: 'code',
      render: (text: string, record: any) => (
        <Button type="link" onClick={() => navigate(`/master/accounts/${record.id}`)} style={{ padding: 0 }}>
          {text}
        </Button>
      ),
      width: '30%',
    },
    {
      title: 'Tên tài khoản',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Loại TK',
      dataIndex: 'account_type',
      key: 'account_type',
      render: (type: string) => <Tag color="blue">{accountTypeLabels[type] || type}</Tag>,
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="link" onClick={() => navigate(`/master/accounts/${record.id}`)}>Xem Chi tiết</Button>
        </Space>
      ),
    },
  ];

  const selectedType = Form.useWatch('account_type', form);

  const getParentOptions = () => {
    // 1. Lọc bỏ chính nó để tránh tham chiếu vòng
    // 2. Lọc theo account_type nếu đã chọn
    return allAccounts
      .filter(acc => !editingAccount || acc.id !== editingAccount.id)
      .filter(acc => !selectedType || acc.account_type === selectedType)
      .map(acc => (
        <Option key={acc.id} value={acc.id} label={`${acc.code} - ${acc.name}`}>
          {acc.code} - {acc.name}
        </Option>
      ));
  };


  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Hệ thống Tài khoản Kế toán</h2>
        <Space>
          <Search 
            placeholder="Tìm theo mã hoặc tên..." 
            onSearch={fetchAccounts} 
            style={{ width: 300 }} 
            allowClear
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Thêm mới Tài khoản</Button>
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
        defaultExpandAllRows={false}
        expandable={{
          rowExpandable: (record: any) => record.children && record.children.length > 0,
        }}
      />

      <Modal
        title={editingAccount ? "Chỉnh sửa tài khoản" : "Thêm mới tài khoản"}
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="code" label="Mã tài khoản" rules={[{ required: false }]}>
            <Input placeholder="Để trống để tự động sinh" />
          </Form.Item>
          <Form.Item name="name" label="Tên tài khoản" rules={[{ required: true }]}>
            <Input placeholder="VD: Tiền mặt tại quỹ" />
          </Form.Item>
          <Form.Item name="account_type" label="Loại tài khoản" rules={[{ required: true }]}>
            <Select placeholder="Chọn loại tài khoản">
              <Option value="ASSET">Tài sản</Option>
              <Option value="LIABILITY">Nợ phải trả</Option>
              <Option value="EQUITY">Vốn chủ sở hữu</Option>
              <Option value="REVENUE">Doanh thu</Option>
              <Option value="EXPENSE">Chi phí</Option>
            </Select>
          </Form.Item>
          <Form.Item name="parent" label="Tài khoản mẹ">
             <Select 
                placeholder="Chọn tài khoản mẹ" 
                showSearch 
                allowClear
                filterOption={(input, option) => {
                  const label = (option?.label as string) || '';
                  return removeAccents(label.toLowerCase()).indexOf(removeAccents(input.toLowerCase())) >= 0;
                }}
             >
               {getParentOptions()}
             </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>Lưu</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AccountList;
