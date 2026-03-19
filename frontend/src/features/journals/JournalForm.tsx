import React, { useEffect, useState } from 'react';
import { Form, Input, Select, Button, DatePicker, Space, InputNumber, Divider, message, Card } from 'antd';
import { MinusCircleOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import api from '../../services/api';
import dayjs from 'dayjs';
import { parseError } from '../../utils/errorUtils';

const { Option } = Select;
const { TextArea } = Input;

interface JournalFormProps {
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

const JournalForm: React.FC<JournalFormProps> = ({ initialData, onSuccess, onCancel }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [totalDebit, setTotalDebit] = useState(0);
  const [totalCredit, setTotalCredit] = useState(0);

  useEffect(() => {
    fetchMasterData();
    if (initialData) {
      const formattedInitialData = {
        ...initialData,
        date: dayjs(initialData.date),
        items: initialData.items.map((item: any) => ({
          ...item,
          account: item.account_id || item.account // Đảm bảo lấy ID tài khoản
        }))
      };
      form.setFieldsValue(formattedInitialData);
      onValuesChange(null, formattedInitialData);
    }
  }, [initialData]);

  const fetchMasterData = async () => {
    try {
      const [accRes, partnerRes] = await Promise.all([
        api.get('master/accounts/?flat=true'),
        api.get('master/partners/')
      ]);
      setAccounts(accRes.data);
      setPartners(partnerRes.data);
    } catch (error) {
      message.error('Không thể tải danh sách tài khoản hoặc đối tượng.');
    }
  };

  const onValuesChange = (_: any, allValues: any) => {
    const items = allValues.items || [];
    const debit = items.reduce((sum: number, item: any) => sum + (Number(item?.debit) || 0), 0);
    const credit = items.reduce((sum: number, item: any) => sum + (Number(item?.credit) || 0), 0);
    setTotalDebit(debit);
    setTotalCredit(credit);
  };

  const onFinish = async (values: any) => {
    if (totalDebit !== totalCredit) {
      message.error('Chứng từ không cân bằng! Tổng Nợ phải bằng Tổng Có.');
      return;
    }

    if (totalDebit === 0) {
      message.error('Số tiền chứng từ phải lớn hơn 0.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...values,
        date: values.date.format('YYYY-MM-DD'),
        items: values.items.map((item: any) => ({
          ...item,
          debit: Number(item.debit) || 0,
          credit: Number(item.credit) || 0,
        }))
      };

      if (initialData?.id) {
        await api.patch(`accounting/journals/${initialData.id}/`, payload);
        message.success('Cập nhật chứng từ thành công!');
      } else {
        await api.post('accounting/journals/', payload);
        message.success('Lập chứng từ thành công!');
      }
      onSuccess();
    } catch (error) {
      message.error(parseError(error, 'Lỗi khi lưu chứng từ.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={onFinish}
      onValuesChange={onValuesChange}
      initialValues={{
        date: dayjs(),
        entry_type: 'PK',
        items: [{}, {}] // Mặc định 2 dòng cho tiện
      }}
    >
      <Card title="Thông tin chung" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
          <Form.Item name="date" label="Ngày hạch toán" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item name="entry_type" label="Loại chứng từ" rules={[{ required: true }]}>
            <Select>
              <Option value="PK">Phiếu kế toán (PK)</Option>
              <Option value="PT">Phiếu thu (PT)</Option>
              <Option value="PC">Phiếu chi (PC)</Option>
              <Option value="PKH">Phiếu khấu hao (PKH)</Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="Diễn giải chung" rules={[{ required: true }]}>
            <TextArea rows={1} placeholder="Nhập diễn giải chứng từ..." />
          </Form.Item>
        </div>
      </Card>

      <Card title="Chi tiết định khoản (Bút toán)">
        <Form.List name="items">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Space key={key} style={{ display: 'flex', marginBottom: 8, alignItems: 'start' }} align="baseline">
                  <Form.Item
                    {...restField}
                    name={[name, 'account']}
                    rules={[{ required: true, message: 'Chọn TK' }]}
                    style={{ width: 180 }}
                  >
                    <Select 
                       showSearch 
                       placeholder="Tài khoản"
                       filterOption={(input, option) => 
                        (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())
                       }
                    >
                      {accounts.map(acc => (
                        <Option key={acc.id} value={acc.id}>{acc.code} - {acc.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    {...restField}
                    name={[name, 'partner']}
                    style={{ width: 180 }}
                  >
                    <Select showSearch placeholder="Đối tượng (nếu có)" allowClear>
                      {partners.map(p => (
                        <Option key={p.id} value={p.id}>{p.partner_code} - {p.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    {...restField}
                    name={[name, 'debit']}
                    style={{ width: 140 }}
                  >
                    <InputNumber
                      placeholder="Nợ"
                      style={{ width: '100%' }}
                      formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={value => value!.replace(/\$\s?|(,*)/g, '')}
                    />
                  </Form.Item>

                  <Form.Item
                    {...restField}
                    name={[name, 'credit']}
                    style={{ width: 140 }}
                  >
                    <InputNumber
                      placeholder="Có"
                      style={{ width: '100%' }}
                      formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={value => value!.replace(/\$\s?|(,*)/g, '')}
                    />
                  </Form.Item>

                  <Form.Item
                    {...restField}
                    name={[name, 'description']}
                    style={{ width: 200 }}
                  >
                    <Input placeholder="Diễn giải dòng" />
                  </Form.Item>

                  <MinusCircleOutlined onClick={() => remove(name)} style={{ marginTop: 8 }} />
                </Space>
              ))}
              <Form.Item>
                <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                  Thêm dòng định khoản
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>

        <Divider />
        
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '40px', fontSize: '16px' }}>
          <div>Tổng Nợ: <b style={{ color: '#1890ff' }}>{totalDebit.toLocaleString()}</b></div>
          <div>Tổng Có: <b style={{ color: '#52c41a' }}>{totalCredit.toLocaleString()}</b></div>
          <div style={{ color: totalDebit === totalCredit ? '#52c41a' : '#ff4d4f' }}>
            Chênh lệch: <b>{(totalDebit - totalCredit).toLocaleString()}</b>
          </div>
        </div>
      </Card>

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
        <Button onClick={onCancel}>Hủy bỏ</Button>
        <Button 
          type="primary" 
          htmlType="submit" 
          icon={<SaveOutlined />} 
          loading={loading}
          disabled={totalDebit !== totalCredit || totalDebit === 0}
        >
          Lưu chứng từ (Ghi sổ)
        </Button>
      </div>
    </Form>
  );
};

export default JournalForm;
