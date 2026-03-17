import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Input, Modal, Form, Select, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { matchesSearch } from '../../utils/searchUtils';
import { parseError } from '../../utils/errorUtils';

const { Search } = Input;
const { Option } = Select;

interface Partner {
  id: number;
  partner_code: string;
  name: string;
  tax_code: string;
  partner_type: string;
}

const PartnerList: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('master/partners/');
      const filtered = searchStr
        ? response.data.filter((item: Partner) => 
            matchesSearch(item.name, searchStr) || matchesSearch(item.partner_code, searchStr)
          )
        : response.data;
      setData(filtered);
    } catch (error) {
      console.error('Lỗi khi tải Danh sách đối tượng', error);
      message.error(parseError(error, 'Không thể tải danh sách đối tượng.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingPartner(null);
    form.resetFields();
    setIsModalOpen(true);
  };



  const handleCancel = () => {
    setIsModalOpen(false);
  };

  const onFinish = async (values: any) => {
    try {
      if (editingPartner) {
        await api.put(`master/partners/${editingPartner.id}/`, values);
        message.success('Cập nhật đối tác thành công.');
      } else {
        await api.post('master/partners/', values);
        message.success('Thêm đối tác thành công.');
      }
      setIsModalOpen(false);
      fetchPartners();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu đối tượng.'));
    }
  };

  const partnerTypeLabels: { [key: string]: string } = {
    'CUSTOMER': 'Khách hàng',
    'VENDOR': 'Nhà cung cấp',
    'EMPLOYEE': 'Nhân viên',
  };

  const getTagColor = (type: string) => {
    switch (type) {
      case 'CUSTOMER': return 'green';
      case 'VENDOR': return 'volcano';
      case 'EMPLOYEE': return 'blue';
      default: return 'default';
    }
  };

  const columns = [
    {
      title: 'Mã đối tượng',
      dataIndex: 'partner_code',
      key: 'partner_code',
      render: (text: string, record: any) => (
        <Button type="link" onClick={() => navigate(`/master/partners/${record.id}`)} style={{ padding: 0 }}>
          {text}
        </Button>
      ),
    },
    {
      title: 'Tên KH / NCC',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Mã số thuế',
      dataIndex: 'tax_code',
      key: 'tax_code',
    },
    {
      title: 'Loại',
      dataIndex: 'partner_type',
      key: 'partner_type',
      render: (type: string) => <Tag color={getTagColor(type)}>{partnerTypeLabels[type] || type}</Tag>,
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
           <Button type="link" onClick={() => navigate(`/master/partners/${record.id}`)}>Chi tiết</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Danh mục Đối tượng (Khách hàng / NCC)</h2>
        <Space>
          <Search placeholder="Tìm theo mã hoặc tên..." onSearch={fetchPartners} style={{ width: 250 }} allowClear />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Thêm Đối tượng</Button>
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
      />

      <Modal
        title={editingPartner ? "Chỉnh sửa đối tác" : "Thêm mới đối tác"}
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="partner_code" label="Mã đối tượng" rules={[{ required: false }]}>
            <Input placeholder="Để trống để tự động sinh" />
          </Form.Item>
          <Form.Item name="name" label="Tên đối tượng" rules={[{ required: true }]}>
            <Input placeholder="VD: Công ty TNHH Giải pháp X" />
          </Form.Item>
          <Form.Item name="tax_code" label="Mã số thuế">
            <Input placeholder="Nhập mã số thuế" />
          </Form.Item>
          <Form.Item name="partner_type" label="Loại đối tác" rules={[{ required: true }]}>
            <Select placeholder="Chọn loại đối tác">
              <Option value="CUSTOMER">Khách hàng</Option>
              <Option value="VENDOR">Nhà cung cấp</Option>
              <Option value="EMPLOYEE">Nhân viên</Option>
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

export default PartnerList;
