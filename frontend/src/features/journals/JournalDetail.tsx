import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Table, Button, Space, Tag, message, Spin, Breadcrumb, Modal, Drawer } from 'antd';
import { PrinterOutlined, ArrowLeftOutlined, HomeOutlined, FileTextOutlined, EditOutlined, CheckOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../../services/api';
import dayjs from 'dayjs';
import JournalPrint from './JournalPrint';
import JournalForm from './JournalForm';
import { useAuth } from '../auth/AuthContext';

const JournalDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isChiefOrAdmin } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const response = await api.get(`accounting/journals/${id}/`);
      setData(response.data);
    } catch (error) {
      console.error('Lỗi tải chi tiết chứng từ', error);
      message.error('Không thể tải chi tiết chứng từ.');
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async () => {
    try {
      await api.post(`accounting/journals/${id}/post_entry/`);
      message.success('Ghi sổ thành công!');
      fetchDetail();
    } catch (error) {
      message.error('Lỗi khi ghi sổ chứng từ.');
    }
  };

  const handleVoid = async () => {
    Modal.confirm({
      title: 'Xác nhận hủy chứng từ',
      content: 'Bạn có chắc chắn muốn hủy chứng từ này không? Hành động này không thể hoàn tác.',
      okText: 'Hủy ngay',
      okType: 'danger',
      onOk: async () => {
        try {
          await api.post(`accounting/journals/${id}/void_entry/`);
          message.success('Đã hủy chứng từ.');
          fetchDetail();
        } catch (error) {
          message.error('Lỗi khi hủy chứng từ.');
        }
      }
    });
  };

  const handleEditSuccess = () => {
    setIsDrawerOpen(false);
    fetchDetail();
  };

  const getStatusTag = (status: string) => {
    switch(status) {
      case 'DRAFT': return <Tag color="orange">Nháp</Tag>;
      case 'POSTED': return <Tag color="green">Đã Ghi Sổ</Tag>;
      case 'VOIDED': return <Tag color="red">Đã Hủy</Tag>;
      default: return <Tag>{status}</Tag>;
    }
  };

  const columns = [
    {
      title: 'Tài khoản',
      key: 'account',
      render: (record: any) => `${record.account_code} - ${record.account_name}`,
    },
    {
      title: 'Đối tượng',
      dataIndex: 'partner_name',
      key: 'partner_name',
    },
    {
      title: 'Diễn giải',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: 'Nợ',
      dataIndex: 'debit',
      key: 'debit',
      align: 'right' as const,
      render: (val: any) => Number(val || 0).toLocaleString('vi-VN'),
    },
    {
      title: 'Có',
      dataIndex: 'credit',
      key: 'credit',
      align: 'right' as const,
      render: (val: any) => Number(val || 0).toLocaleString('vi-VN'),
    },
  ];

  if (loading) return <div style={{ textAlign: 'center', padding: '100px' }}><Spin size="large" /></div>;
  if (!data) return <div style={{ textAlign: 'center', padding: '100px' }}>Không tìm thấy dữ liệu.</div>;

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item href="/"><HomeOutlined /></Breadcrumb.Item>
        <Breadcrumb.Item href="/gl/journal-entries">Sổ chứng từ gốc</Breadcrumb.Item>
        <Breadcrumb.Item>Chi tiết {data.entry_number}</Breadcrumb.Item>
      </Breadcrumb>

      <Card
        title={<Space><FileTextOutlined /> <span>Chi tiết Chứng từ: {data.entry_number}</span></Space>}
        extra={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>Quay lại</Button>
            {isChiefOrAdmin && data.status === 'DRAFT' && (
              <Button type="primary" icon={<CheckOutlined />} onClick={handlePost} style={{ background: '#52c41a' }}>Ghi sổ</Button>
            )}
            {data.status === 'DRAFT' && (
              <Button icon={<EditOutlined />} onClick={() => setIsDrawerOpen(true)}>Sửa</Button>
            )}
            {isChiefOrAdmin && data.status !== 'VOIDED' && (
              <Button danger icon={<DeleteOutlined />} onClick={handleVoid}>Hủy</Button>
            )}
            <Button type="default" icon={<PrinterOutlined />} onClick={() => setIsPrintModalOpen(true)}>In phiếu</Button>
          </Space>
        }
      >
        <Descriptions bordered column={2} style={{ marginBottom: 24 }}>
          <Descriptions.Item label="Số chứng từ">{data.entry_number}</Descriptions.Item>
          <Descriptions.Item label="Ngày hạch toán">{dayjs(data.date).format('DD/MM/YYYY')}</Descriptions.Item>
          <Descriptions.Item label="Loại chứng từ">{data.entry_type}</Descriptions.Item>
          <Descriptions.Item label="Trạng thái">{getStatusTag(data.status)}</Descriptions.Item>
          <Descriptions.Item label="Người lập">{data.created_by_name || 'Hệ thống'}</Descriptions.Item>
          <Descriptions.Item label="Ngày tạo">{dayjs(data.created_at).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>
          <Descriptions.Item label="Diễn giải" span={2}>{data.description}</Descriptions.Item>
        </Descriptions>

        <Table
          columns={columns}
          dataSource={data.items}
          rowKey="id"
          pagination={false}
          summary={(pageData) => {
            let totalDebit = 0;
            let totalCredit = 0;
            pageData.forEach((item: any) => {
              totalDebit += Number(item.debit || 0);
              totalCredit += Number(item.credit || 0);
            });

            return (
              <Table.Summary.Row style={{ background: '#fafafa', fontWeight: 'bold' }}>
                <Table.Summary.Cell index={0} colSpan={3}>Tổng cộng</Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">{totalDebit.toLocaleString('vi-VN')}</Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">{totalCredit.toLocaleString('vi-VN')}</Table.Summary.Cell>
              </Table.Summary.Row>
            );
          }}
        />
      </Card>

      <Modal
        title="Xem trước mẫu in"
        open={isPrintModalOpen}
        onCancel={() => setIsPrintModalOpen(false)}
        width={1000}
        footer={[
          <Button key="back" onClick={() => setIsPrintModalOpen(false)}>Đóng</Button>,
          <Button key="submit" type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>
            In ngay
          </Button>
        ]}
      >
        {data && <JournalPrint data={data} />}
      </Modal>

      <Drawer
        title={`Sửa chứng từ: ${data.entry_number}`}
        width={900}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
        styles={{ body: { paddingBottom: 80 } }}
        destroyOnClose
      >
        <JournalForm 
          initialData={data}
          onSuccess={handleEditSuccess} 
          onCancel={() => setIsDrawerOpen(false)} 
        />
      </Drawer>
    </div>
  );
};

export default JournalDetail;
