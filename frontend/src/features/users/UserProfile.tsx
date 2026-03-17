import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, message, Spin, Avatar, Divider, Descriptions } from 'antd';
import { UserOutlined, MailOutlined, IdcardOutlined, SaveOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { parseError } from '../../utils/errorUtils';

const UserProfile: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get('users/me/');
      setUser(response.data);
      form.setFieldsValue(response.data);
    } catch (err) {
      console.error('Lỗi khi tải hồ sơ:', err);
      message.error(parseError(err, 'Không thể tải thông tin cá nhân.'));
    } finally {
      setLoading(false);
    }
  };

  const onFinish = async (values: any) => {
    setSaving(true);
    try {
      // Chỉ gửi password nếu người dùng nhập mới
      const payload = { ...values };
      if (!payload.password) {
        delete payload.password;
      }
      
      await api.patch('users/me/', payload);
      message.success('Cập nhật thông tin thành công.');
      fetchProfile();
    } catch (error) {
      message.error('Lỗi khi cập nhật thông tin.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  const roleLabels: { [key: string]: string } = {
    'ACCOUNTANT': 'Kế toán viên',
    'CHIEF_ACCOUNTANT': 'Kế toán trưởng',
    'ADMIN': 'Quản trị viên',
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Card title="Thông tin cá nhân" bordered={false}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Avatar size={100} icon={<UserOutlined />} src={user?.avatar} />
          <h2 style={{ marginTop: 16 }}>{user?.full_name || user?.username}</h2>
          <Descriptions column={1} size="small" style={{ maxWidth: 300, margin: '0 auto' }}>
             <Descriptions.Item label="Vai trò">
                <span style={{ fontWeight: 'bold', color: '#722ed1' }}>{roleLabels[user?.role] || user?.role}</span>
             </Descriptions.Item>
          </Descriptions>
        </div>
        
        <Divider>Chỉnh sửa thông tin</Divider>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={user}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Form.Item name="username" label="Tên đăng nhập">
              <Input prefix={<UserOutlined />} disabled />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
              <Input prefix={<MailOutlined />} />
            </Form.Item>
            <Form.Item name="full_name" label="Họ tên" rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}>
              <Input prefix={<IdcardOutlined />} />
            </Form.Item>
            <Form.Item name="password" label="Mật khẩu mới (Để trống nếu không đổi)">
              <Input.Password placeholder="Nhập mật khẩu mới nếu muốn thay đổi" />
            </Form.Item>
          </div>

          <Form.Item style={{ marginTop: 16 }}>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving} block size="large">
              Lưu thay đổi
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default UserProfile;
