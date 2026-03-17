import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, Select, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { parseError } from '../../utils/errorUtils';

const { Option } = Select;

interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

const UserList: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('users/');
      setUsers(response.data);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải danh sách người dùng.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingUser(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record: User) => {
    setEditingUser(record);
    form.setFieldsValue(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`users/${id}/`);
      message.success('Xóa người dùng thành công.');
      fetchUsers();
    } catch (error) {
      message.error(parseError(error, 'Không thể xóa người dùng.'));
    }
  };

  const onFinish = async (values: any) => {
    try {
      if (editingUser) {
        await api.put(`users/${editingUser.id}/`, values);
        message.success('Cập nhật người dùng thành công.');
      } else {
        await api.post('users/', values);
        message.success('Thêm người dùng thành công.');
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu thông tin người dùng.'));
    }
  };

  const roleLabels: { [key: string]: string } = {
    'ACCOUNTANT': 'Kế toán viên',
    'CHIEF_ACCOUNTANT': 'Kế toán trưởng',
    'ADMIN': 'Quản trị viên',
  };

  const columns = [
    { title: 'Tên đăng nhập', dataIndex: 'username', key: 'username' },
    { title: 'Họ tên', dataIndex: 'full_name', key: 'full_name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { 
      title: 'Vai trò', 
      dataIndex: 'role', 
      key: 'role',
      render: (role: string) => <Tag color="purple">{roleLabels[role] || role}</Tag>
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: User) => (
        <Space size="middle">
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>Sửa</Button>
          <Popconfirm title="Xóa người dùng này?" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>Xóa</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Quản lý người dùng</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Thêm người dùng</Button>
      </div>
      <Table columns={columns} dataSource={users} rowKey="id" loading={loading} />

      <Modal
        title={editingUser ? "Sửa người dùng" : "Thêm người dùng"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true }]}>
            <Input disabled={!!editingUser} />
          </Form.Item>
          {!editingUser && (
            <Form.Item name="password" label="Mật khẩu" rules={[{ required: true }]}>
              <Input.Password />
            </Form.Item>
          )}
          <Form.Item name="full_name" label="Họ tên" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Vai trò" rules={[{ required: true }]}>
            <Select>
              <Option value="ACCOUNTANT">Kế toán viên</Option>
              <Option value="CHIEF_ACCOUNTANT">Kế toán trưởng</Option>
              <Option value="ADMIN">Quản trị viên</Option>
            </Select>
          </Form.Item>
          <Button type="primary" htmlType="submit" block>Lưu</Button>
        </Form>
      </Modal>
    </div>
  );
};

export default UserList;
