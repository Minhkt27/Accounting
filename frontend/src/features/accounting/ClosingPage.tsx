import React, { useEffect, useState } from 'react';
import { Table, Button, Card, Typography, message, Space, Modal, Tag, Alert } from 'antd';
import { LockOutlined, CheckCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import api from '../../services/api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const ClosingPage: React.FC = () => {
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPeriods();
  }, []);

  const fetchPeriods = async () => {
    setLoading(true);
    try {
      const response = await api.get('accounting/periods/');
      setPeriods(response.data);
    } catch (error) {
      message.error('Không thể tải danh sách kỳ kế toán.');
    } finally {
      setLoading(false);
    }
  };

  const handleClosePeriod = (period: any) => {
    Modal.confirm({
      title: `Xác nhận khóa sổ kỳ ${period.month}/${period.year}?`,
      icon: <ExclamationCircleOutlined />,
      content: 'Hành động này sẽ tự động sinh các bút toán kết chuyển doanh thu, chi phí và lợi nhuận. Sau khi khóa, bạn sẽ không thể thay đổi dữ liệu của kỳ này.',
      okText: 'Xác nhận khóa sổ',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          const response = await api.post(`accounting/periods/${period.id}/close_period/`);
          message.success(response.data.message);
          fetchPeriods();
        } catch (error: any) {
          const errMsg = error.response?.data?.error || 'Có lỗi xảy ra khi khóa sổ.';
          message.error(errMsg);
        }
      },
    });
  };

  const columns = [
    {
      title: 'Kỳ kế toán',
      key: 'period',
      render: (record: any) => `Tháng ${record.month}/${record.year}`,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        status === 'CLOSED' ? 
        <Tag color="error" icon={<LockOutlined />}>Đã khóa sổ</Tag> : 
        <Tag color="processing" icon={<CheckCircleOutlined />}>Đang mở</Tag>
      ),
    },
    {
      title: 'Ngày khóa',
      dataIndex: 'closed_at',
      key: 'closed_at',
      render: (val: string) => val ? dayjs(val).format('DD/MM/YYYY HH:mm') : '-',
    },
    {
      title: 'Người khóa',
      key: 'closed_by_name',
      render: (record: any) => record.closed_by_name || '-',
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (record: any) => (
        record.status === 'OPEN' ? (
          <Button 
            type="primary" 
            danger 
            icon={<LockOutlined />} 
            onClick={() => handleClosePeriod(record)}
          >
            Khóa sổ
          </Button>
        ) : (
          <Text type="secondary">Kỳ đã đóng</Text>
        )
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>Khóa sổ kế toán (Period-End Closing)</Title>
      <Alert
        message="Lưu ý quan trọng"
        description="Quy trình khóa sổ sẽ thực hiện kết chuyển toàn bộ số dư từ các tài khoản doanh thu (Loại 5, 7) và chi phí (Loại 6, 8) sang tài khoản xác định kết quả kinh doanh (911), sau đó kết chuyển lãi/lỗ sang lợi nhuận chưa phân phối (421). Mọi chứng từ trong kỳ sau khi khóa sẽ không thể chỉnh sửa."
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
      />
      
      <Card title="Danh sách các kỳ kế toán">
        <Table 
          dataSource={periods} 
          columns={columns} 
          rowKey="id" 
          loading={loading}
          pagination={false}
        />
      </Card>
      
      <div style={{ marginTop: 24 }}>
        <Text type="secondary">
          * Nếu không thấy kỳ kế toán mong muốn, vui lòng liên hệ Admin để khởi tạo kỳ mới.
        </Text>
      </div>
    </div>
  );
};

export default ClosingPage;
