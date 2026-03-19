import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Input, Drawer, Modal, message } from 'antd';
import { PlusOutlined, ReloadOutlined, PrinterOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { matchesSearch } from '../../utils/searchUtils';
import JournalForm from './JournalForm';
import JournalPrint from './JournalPrint';

const { Search } = Input;

interface JournalItem {
  account_code: string;
  account_name: string;
  partner_name?: string;
  description: string;
  debit: number;
  credit: number;
}

interface JournalEntry {
  id: number;
  entry_type: string;
  entry_number: string;
  date: string;
  status: string;
  description: string;
  created_by_name?: string;
  items: JournalItem[];
}

import { useAuth } from '../auth/AuthContext';

const JournalList: React.FC = () => {
  const [data, setData] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [printData, setPrintData] = useState<JournalEntry | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  useEffect(() => {
    fetchJournals();
  }, []);

  const fetchJournals = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('accounting/journals/');
      const items = response.data.map((entry: any) => ({
        ...entry,
        items: entry.items || []
      }));
      const filtered = searchStr
        ? items.filter((entry: JournalEntry) => 
            matchesSearch(entry.entry_number, searchStr) || matchesSearch(entry.description, searchStr)
          )
        : items;
      setData(filtered);
    } catch (error) {
      console.error('Lỗi tải danh sách Chứng từ', error);
      message.error('Không thể tải danh sách chứng từ.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = (record: JournalEntry) => {
    setPrintData(record);
    setIsPrintModalOpen(true);
  };

  const executePrint = () => {
    window.print();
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
      title: 'Số chứng từ',
      dataIndex: 'entry_number',
      key: 'entry_number',
      render: (text: string, record: JournalEntry) => (
        <Link to={`/gl/journal-entries/${record.id}`} style={{ fontWeight: 600 }}>{text}</Link>
      )
    },
    {
      title: 'Ngày HT',
      dataIndex: 'date',
      key: 'date',
    },
    {
      title: 'Diễn giải',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => getStatusTag(status),
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: JournalEntry) => (
        <Space size="middle">
          <Link to={`/gl/journal-entries/${record.id}`}>Xem</Link>
          <Button 
            type="link" 
            style={{ padding: 0 }} 
            icon={<PrinterOutlined />} 
            onClick={() => handlePrint(record)}
          >
            In Phiếu
          </Button>
        </Space>
      ),
    },
  ];

  const handleCreateSuccess = () => {
    setIsDrawerOpen(false);
    fetchJournals();
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Sổ chứng từ gốc (Journal Entries)</h2>
        <Space>
          <Search placeholder="Tìm số chứng từ hoặc diễn giải..." onSearch={fetchJournals} style={{ width: 250 }} allowClear />
          <Button icon={<ReloadOutlined />} onClick={() => fetchJournals()} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>
            Lập chứng từ (PK)
          </Button>
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
      />

      <Drawer
        title="Lập phiếu kế toán mới"
        width={900}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
        bodyStyle={{ paddingBottom: 80 }}
        destroyOnClose
      >
        <JournalForm 
          onSuccess={handleCreateSuccess} 
          onCancel={() => setIsDrawerOpen(false)} 
        />
      </Drawer>

      <Modal
        title="Xem trước mẫu in"
        open={isPrintModalOpen}
        onCancel={() => setIsPrintModalOpen(false)}
        width={1000}
        footer={[
          <Button key="back" onClick={() => setIsPrintModalOpen(false)}>Đóng</Button>,
          <Button key="submit" type="primary" icon={<PrinterOutlined />} onClick={executePrint}>
            In ngay
          </Button>
        ]}
      >
        {printData && <JournalPrint data={printData} />}
      </Modal>
    </div>
  );
};

export default JournalList;
