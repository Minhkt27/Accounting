import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Button, Space, message, Spin, Tag, Modal, Table, Breadcrumb, Divider } from 'antd';
import { DeleteOutlined, ArrowLeftOutlined, HomeOutlined, FileTextOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { parseError } from '../../utils/errorUtils';
import dayjs from 'dayjs';



const InvoiceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [partners, setPartners] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);

  useEffect(() => {
    fetchInvoice();
    fetchCurrentUser();
    fetchPartners();
    fetchAccounts();
  }, [id]);

  const fetchInvoice = async () => {
    setLoading(true);
    try {
      const response = await api.get(`invoicing/invoices/${id}/`);
      setInvoice(response.data);
    } catch (error) {
      message.error(parseError(error, 'Không thể tải thông tin hóa đơn.'));
      navigate('/sub-ledgers/invoices');
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentUser = async () => {
    const res = await api.get('users/me/');
    setCurrentUser(res.data);
  };

  const fetchPartners = async () => {
    const res = await api.get('master/partners/');
    setPartners(res.data);
  };

  const fetchAccounts = async () => {
    const res = await api.get('master/accounts/');
    setAccounts(res.data);
  };

  const handleApprove = async () => {
    Modal.confirm({
      title: 'Xác nhận duyệt hóa đơn',
      content: 'Sau khi duyệt, hóa đơn sẽ được hạch toán tự động vào sổ cái và không thể sửa đổi nội dung. Bạn có chắc chắn muốn duyệt không?',
      okText: 'Duyệt',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await api.post(`invoicing/invoices/${id}/approve/`);
          message.success('Duyệt hóa đơn thành công!');
          fetchInvoice();
        } catch (error) {
          message.error(parseError(error, 'Lỗi duyệt hóa đơn'));
        }
      }
    });
  };

  const handleVoid = async () => {
    Modal.confirm({
      title: 'Xác nhận hủy hóa đơn',
      content: 'Bạn có chắc chắn muốn hủy hóa đơn này không? Bút toán hạch toán liên quan cũng sẽ bị hủy.',
      okText: 'Hủy hóa đơn',
      okType: 'danger',
      cancelText: 'Quay lại',
      onOk: async () => {
        try {
          await api.post(`invoicing/invoices/${id}/void/`);
          message.success('Hủy hóa đơn thành công.');
          fetchInvoice();
        } catch (error) {
          message.error(parseError(error, 'Lỗi hủy hóa đơn'));
        }
      }
    });
  };

  const handleDelete = async () => {
    Modal.confirm({
      title: 'Xác nhận xóa hóa đơn',
      content: 'Bạn có chắc chắn muốn xóa hóa đơn này không?',
      okText: 'Xóa',
      okType: 'danger',
      onOk: async () => {
        try {
          await api.delete(`invoicing/invoices/${id}/`);
          message.success('Xóa hóa đơn thành công.');
          navigate('/sub-ledgers/invoices');
        } catch (error) {
          message.error(parseError(error, 'Lỗi khi xóa hóa đơn.'));
        }
      },
    });
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" tip="Đang tải..." /></div>;
  }

  const columns = [
    { title: 'Nội dung / Mô tả', dataIndex: 'description', key: 'description' },
    { 
        title: 'Tài khoản', 
        dataIndex: 'account', 
        key: 'account',
        render: (accId: number) => {
            const acc = accounts.find(a => a.id === accId);
            return acc ? `${acc.code} - ${acc.name}` : accId;
        }
    },
    { 
        title: 'Số tiền', 
        dataIndex: 'amount', 
        key: 'amount',
        render: (val: any) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val))
    },
    { title: 'Thuế %', dataIndex: 'tax_rate', key: 'tax_rate' },
  ];

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item onClick={() => navigate('/')}><HomeOutlined /></Breadcrumb.Item>
        <Breadcrumb.Item onClick={() => navigate('/sub-ledgers/invoices')}>
          <FileTextOutlined /> <span>Hóa đơn</span>
        </Breadcrumb.Item>
        <Breadcrumb.Item>{invoice.invoice_number}</Breadcrumb.Item>
      </Breadcrumb>

      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/sub-ledgers/invoices')}>Quay lại</Button>
      </Space>

      <Card
        title={<Space><FileTextOutlined /> <span>Chi tiết hóa đơn: {invoice.invoice_number}</span></Space>}
        extra={
          <Space>
            {invoice.status === 'DRAFT' && currentUser?.role !== 'ACCOUNTANT' && (
              <Button type="primary" ghost icon={<CheckCircleOutlined />} onClick={handleApprove}>Duyệt</Button>
            )}
            {invoice.status === 'POSTED' && currentUser?.role !== 'ACCOUNTANT' && (
              <Button danger ghost icon={<CloseCircleOutlined />} onClick={handleVoid}>Hủy bỏ</Button>
            )}
            {invoice.status === 'DRAFT' && (
              <Button type="primary" ghost danger icon={<DeleteOutlined />} onClick={handleDelete}>Xóa</Button>
            )}
          </Space>
        }
      >
        <Descriptions bordered column={2}>
          <Descriptions.Item label="Số hóa đơn"><b>{invoice.invoice_number}</b></Descriptions.Item>
          <Descriptions.Item label="Loại">
            <Tag color={invoice.invoice_type === 'SALE' ? 'blue' : 'magenta'}>
               {invoice.invoice_type === 'SALE' ? 'Bán Ra' : 'Mua Vào'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Đối tượng">
            {partners.find(p => p.id === invoice.partner)?.name || invoice.partner}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày">
            {dayjs(invoice.invoice_date).format('DD/MM/YYYY')}
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            <Tag color={invoice.status === 'POSTED' ? 'green' : invoice.status === 'VOIDED' ? 'red' : 'orange'}>
               {invoice.status === 'POSTED' ? 'Đã duyệt' : invoice.status === 'VOIDED' ? 'Đã hủy' : 'Nháp'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Tổng cộng">
            <b style={{ fontSize: '1.2em', color: '#f5222d' }}>
              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(invoice.total_amount) + Number(invoice.tax_amount))}
            </b>
          </Descriptions.Item>
          {invoice.journal_entry && (
            <Descriptions.Item label="Mã bút toán hạch toán" span={2}>
               <Tag color="purple">JE ID: {invoice.journal_entry}</Tag>
            </Descriptions.Item>
          )}
        </Descriptions>

        <Divider>Danh sách hàng hóa / dịch vụ</Divider>
        <Table 
            dataSource={invoice.lines} 
            columns={columns} 
            rowKey="id" 
            pagination={false} 
            summary={() => (
                <Table.Summary fixed>
                    <Table.Summary.Row>
                        <Table.Summary.Cell index={0} colSpan={2}><b>Cộng tiền hàng:</b></Table.Summary.Cell>
                        <Table.Summary.Cell index={1}><b>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(invoice.total_amount))}</b></Table.Summary.Cell>
                        <Table.Summary.Cell index={2} />
                    </Table.Summary.Row>
                    <Table.Summary.Row>
                        <Table.Summary.Cell index={0} colSpan={2}><b>Tiền thuế GTGT:</b></Table.Summary.Cell>
                        <Table.Summary.Cell index={1}><b>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(invoice.tax_amount))}</b></Table.Summary.Cell>
                        <Table.Summary.Cell index={2} />
                    </Table.Summary.Row>
                </Table.Summary>
            )}
        />
      </Card>
    </div>
  );
};

export default InvoiceDetail;
