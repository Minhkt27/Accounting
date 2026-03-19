import { Table } from 'antd';
import dayjs from 'dayjs';

interface JournalItem {
  account_code: string;
  account_name: string;
  partner_name?: string;
  description: string;
  debit: number;
  credit: number;
}

interface JournalEntry {
  entry_type: string;
  entry_number: string;
  date: string;
  description: string;
  created_by_name?: string;
  items: JournalItem[];
}

interface JournalPrintProps {
  data: JournalEntry;
}

const JournalPrint: React.FC<JournalPrintProps> = ({ data }) => {
  const totalDebit = data.items.reduce((sum, item) => sum + Number(item.debit), 0);
  const totalCredit = data.items.reduce((sum, item) => sum + Number(item.credit), 0);

  const columns = [
    {
      title: 'Diễn giải',
      dataIndex: 'description',
      key: 'description',
      width: '40%',
    },
    {
      title: 'TK Nợ/Có',
      dataIndex: 'account_code',
      key: 'account_code',
      align: 'center' as const,
    },
    {
      title: 'Số tiền Nợ',
      dataIndex: 'debit',
      key: 'debit',
      align: 'right' as const,
      render: (val: number) => val > 0 ? val.toLocaleString() : '',
    },
    {
      title: 'Số tiền Có',
      dataIndex: 'credit',
      key: 'credit',
      align: 'right' as const,
      render: (val: number) => val > 0 ? val.toLocaleString() : '',
    },
  ];

  return (
    <div style={{ padding: '20px', background: '#white', color: '#000', fontFamily: 'Times New Roman, serif' }} className="printable-voucher">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h3 style={{ margin: 0 }}>CÔNG TY TNHH GIẢI PHÁP SEN ARCHITECT</h3>
          <p style={{ margin: 0, fontSize: '12px' }}>Địa chỉ: Thành phố Hồ Chí Minh, Việt Nam</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <h3 style={{ margin: 0 }}>PHIẾU KẾ TOÁN</h3>
          <p style={{ margin: 0 }}>Số: <b>{data.entry_number}</b></p>
          <p style={{ margin: 0, fontSize: '12px' }}>Ngày hạch toán: {dayjs(data.date).format('DD/MM/YYYY')}</p>
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <p><b>Nội dung:</b> {data.description}</p>
      </div>

      <Table
        dataSource={data.items}
        columns={columns}
        pagination={false}
        bordered
        size="small"
        rowKey={(_, index) => index?.toString() || ''}
        summary={() => (
          <Table.Summary fixed>
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={2}><b>Cộng tổng cộng</b></Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right"><b>{totalDebit.toLocaleString()}</b></Table.Summary.Cell>
              <Table.Summary.Cell index={2} align="right"><b>{totalCredit.toLocaleString()}</b></Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />

      <div style={{ marginTop: '40px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', textAlign: 'center' }}>
        <div>
          <b>Người lập biểu</b>
          <p style={{ fontSize: '12px', fontStyle: 'italic' }}>(Ký, họ tên)</p>
          <div style={{ height: '80px' }}></div>
          <p><b>{data.created_by_name || 'Admin'}</b></p>
        </div>
        <div>
          <b>Người nộp/nhận</b>
          <p style={{ fontSize: '12px', fontStyle: 'italic' }}>(Ký, họ tên)</p>
        </div>
        <div>
          <b>Kế toán trưởng</b>
          <p style={{ fontSize: '12px', fontStyle: 'italic' }}>(Ký, họ tên)</p>
        </div>
        <div>
          <b>Giám đốc</b>
          <p style={{ fontSize: '12px', fontStyle: 'italic' }}>(Ký, họ tên, đóng dấu)</p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * { visibility: hidden; }
          .printable-voucher, .printable-voucher * { visibility: visible; }
          .printable-voucher {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .ant-btn, .ant-modal-close, .ant-modal-footer { display: none !important; }
        }
      `}} />
    </div>
  );
};

export default JournalPrint;
