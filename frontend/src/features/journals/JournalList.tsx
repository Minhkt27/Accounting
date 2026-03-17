import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Input } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { matchesSearch } from '../../utils/searchUtils';

const { Search } = Input;

interface JournalEntry {
  id: number;
  entry_type: string;
  entry_number: string;
  date: string;
  status: string;
  description: string;
}

const JournalList: React.FC = () => {
  const [data, setData] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchJournals();
  }, []);

  const fetchJournals = async (searchStr: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('accounting/journals/');
      const filtered = searchStr
        ? response.data.filter((entry: JournalEntry) => 
            matchesSearch(entry.entry_number, searchStr) || matchesSearch(entry.description, searchStr)
          )
        : response.data;
      setData(filtered);
    } catch (error) {
      console.error('Lỗi tải danh sách Chứng từ', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusTag = (status: string) => {
    switch(status) {
      case 'DRAFT': return <Tag color="orange">Nháp</Tag>;
      case 'POSTED': return <Tag color="green">Đã Ghi Sổ</Tag>;
      case 'VOIDED': return <Tag color="red">Đã Hủy</Tag>;
      default: return <Tag>Unknown</Tag>;
    }
  };

  const columns = [
    {
      title: 'Số chứng từ',
      dataIndex: 'entry_number',
      key: 'entry_number',
      render: (text: string) => <a>{text}</a>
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
          {record.status === 'DRAFT' && <a>Ghi sổ</a>}
          {record.status === 'DRAFT' && <a>Sửa</a>}
          {record.status !== 'VOIDED' && <a style={{ color: 'red' }}>Hủy</a>}
          <a>In Phiếu</a>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Sổ chứng từ gốc (Journal Entries)</h2>
        <Space>
          <Search placeholder="Tìm số chứng từ hoặc diễn giải..." onSearch={fetchJournals} style={{ width: 250 }} allowClear />
          <Button type="primary" icon={<PlusOutlined />}>Lập chứng từ (PK)</Button>
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
      />
    </div>
  );
};

export default JournalList;
