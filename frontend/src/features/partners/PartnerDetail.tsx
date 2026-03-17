import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Button, Space, message, Spin, Tag, Modal, Form, Input, Select, Breadcrumb } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, HomeOutlined, ContactsOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { parseError } from '../../utils/errorUtils';

const { Option } = Select;

const PartnerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [partner, setPartner] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchPartner();
  }, [id]);

  const fetchPartner = async () => {
    setLoading(true);
    try {
      const response = await api.get(`master/partners/${id}/`);
      setPartner(response.data);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải thông tin đối tượng.'));
      navigate('/master/partners');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    Modal.confirm({
      title: 'Xác nhận xóa đối tượng',
      content: 'Bạn có chắc chắn muốn xóa đối tượng này không? Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await api.delete(`master/partners/${id}/`);
          message.success('Xóa đối tượng thành công.');
          navigate('/master/partners');
        } catch (error) {
          message.error(parseError(error, 'Lỗi khi xóa đối tượng.'));
        }
      },
    });
  };

  const handleEdit = () => {
    form.setFieldsValue(partner);
    setIsEditModalOpen(true);
  };

  const onEditFinish = async (values: any) => {
    try {
      const response = await api.put(`master/partners/${id}/`, values);
      setPartner(response.data);
      message.success('Cập nhật đối tượng thành công.');
      setIsEditModalOpen(false);
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi cập nhật đối tượng.'));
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
        <Breadcrumb.Item href="/master/partners" onClick={(e) => { e.preventDefault(); navigate('/master/partners'); }}>
          <ContactsOutlined />
          <span>Danh sách Đối tượng</span>
        </Breadcrumb.Item>
        <Breadcrumb.Item>Chi tiết: {partner.partner_code}</Breadcrumb.Item>
      </Breadcrumb>

      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/master/partners')}>
          Quay lại danh sách
        </Button>
      </div>

      <Card
        title={
          <Space>
            <ContactsOutlined />
            <span>Thông tin chi tiết đối tượng</span>
          </Space>
        }
        extra={
          <Space>
            <Button type="primary" icon={<EditOutlined />} onClick={handleEdit}>
              Chỉnh sửa
            </Button>
            <Button type="primary" danger icon={<DeleteOutlined />} onClick={handleDelete}>
              Xóa đối tượng
            </Button>
          </Space>
        }
      >
        <Descriptions bordered column={{ xxl: 2, xl: 2, lg: 2, md: 1, sm: 1, xs: 1 }}>
          <Descriptions.Item label="Mã đối tượng" span={1}>
            <b style={{ color: '#1890ff' }}>{partner.partner_code}</b>
          </Descriptions.Item>
          <Descriptions.Item label="Tên đối tượng" span={1}>
            {partner.name}
          </Descriptions.Item>
          <Descriptions.Item label="Loại đối tượng" span={1}>
            <Tag color={partner.partner_type === 'CUSTOMER' ? 'green' : partner.partner_type === 'VENDOR' ? 'volcano' : 'blue'}>
              {partner.partner_type === 'CUSTOMER' ? 'Khách hàng' : partner.partner_type === 'VENDOR' ? 'Nhà cung cấp' : 'Nhân viên'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Mã số thuế" span={1}>
            {partner.tax_code || 'N/A'}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày tạo" span={1}>
             {new Date(partner.created_at).toLocaleDateString('vi-VN')}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Modal
        title="Cập nhật đối tượng"
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onEditFinish}>
          <Form.Item name="partner_code" label="Mã đối tượng" rules={[{ required: false }]}>
            <Input placeholder="Để trống để tự động sinh" />
          </Form.Item>
          <Form.Item name="name" label="Tên đối tượng" rules={[{ required: true, message: 'Nhập tên đối tượng' }]}>
            <Input placeholder="VD: Công ty TNHH Giải pháp X" />
          </Form.Item>
          <Form.Item name="tax_code" label="Mã số thuế">
            <Input placeholder="VD: 0101234567" />
          </Form.Item>
          <Form.Item name="partner_type" label="Loại đối tượng" rules={[{ required: true }]}>
            <Select>
              <Option value="CUSTOMER">Khách hàng</Option>
              <Option value="VENDOR">Nhà cung cấp</Option>
              <Option value="EMPLOYEE">Nhân viên</Option>
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Lưu thay đổi
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PartnerDetail;
