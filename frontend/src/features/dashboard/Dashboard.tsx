import React, { useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Radio } from 'antd';
import { ArrowUpOutlined, BankOutlined, ShoppingCartOutlined, UserOutlined } from '@ant-design/icons';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import dayjs from 'dayjs';

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    accounts: 0,
    partners: 0,
    invoices: 0,
    balance: 0
  });

  const [invoiceStatusData, setInvoiceStatusData] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [allInvoices, setAllInvoices] = useState<any[]>([]);
  const [timeRange, setTimeRange] = useState<'Tháng' | 'Quý' | 'Năm'>('Tháng');

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (allInvoices.length > 0) {
      processRevenueData(allInvoices, timeRange);
    }
  }, [allInvoices, timeRange]);

  const processRevenueData = (invoices: any[], range: 'Tháng' | 'Quý' | 'Năm') => {
    const revByTime: Record<string, number> = {};
    invoices.forEach((i: any) => {
      if (i.status !== 'VOIDED' && i.status !== 'DRAFT') {
        const d = dayjs(i.date);
        let key = '';
        if (range === 'Tháng') {
          key = d.format('MM/YYYY');
        } else if (range === 'Quý') {
          key = `Q${Math.ceil((d.month() + 1) / 3)}/${d.year()}`;
        } else {
          key = d.format('YYYY');
        }
        revByTime[key] = (revByTime[key] || 0) + Number(i.total_amount || 0);
      }
    });

    let revData = Object.keys(revByTime).map(time => ({
      time,
      'Doanh thu': revByTime[time]
    }));

    if (range === 'Tháng') {
      revData = revData.sort((a, b) => {
        const [ma, ya] = a.time.split('/');
        const [mb, yb] = b.time.split('/');
        return (Number(ya) * 12 + Number(ma)) - (Number(yb) * 12 + Number(mb));
      }).slice(-6);
    } else if (range === 'Quý') {
      revData = revData.sort((a, b) => {
         const [qa, ya] = a.time.replace('Q', '').split('/');
         const [qb, yb] = b.time.replace('Q', '').split('/');
         return (Number(ya) * 10 + Number(qa)) - (Number(yb) * 10 + Number(qb));
      }).slice(-4);
    } else {
      revData = revData.sort((a, b) => Number(a.time) - Number(b.time)).slice(-5);
    }

    setRevenueData(revData);
  };

  const fetchStats = async () => {
    try {
      const [acc, part, inv] = await Promise.all([
        api.get('master/accounts/'),
        api.get('master/partners/'),
        api.get('invoicing/invoices/')
      ]);
      
      const invoices = inv.data;
      setAllInvoices(invoices);
      
      setStats({
        accounts: acc.data.length,
        partners: part.data.length,
        invoices: invoices.length,
        balance: 154000000 // Giả lập số dư
      });

      // Data Process for Invoice Status Donut Chart
      const statusCounts = [
        { name: 'Nháp', value: invoices.filter((i: any) => i.status === 'DRAFT').length, color: '#faad14' },
        { name: 'Đã duyệt', value: invoices.filter((i: any) => i.status === 'POSTED').length, color: '#52c41a' },
        { name: 'Đã hủy', value: invoices.filter((i: any) => i.status === 'VOIDED').length, color: '#ff4d4f' },
      ].filter(d => d.value > 0);
      setInvoiceStatusData(statusCounts);

    } catch (error) {
      console.error('Failed to fetch stats', error);
    } finally {
      setLoading(false);
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: '#fff', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}>
          <p className="label">{`${label}`}</p>
          <p style={{ color: payload[0].color, margin: 0 }}>
            {`${payload[0].name}: ${Number(payload[0].value).toLocaleString('vi-VN')} VNĐ`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ padding: '24px' }}>
      <h2 style={{ marginBottom: '24px' }}>Tổng quan Hệ thống Kế toán</h2>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} loading={loading}>
            <Statistic title="Tổng số Tài khoản" value={stats.accounts} prefix={<BankOutlined />} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} loading={loading}>
            <Statistic title="Đối tác (KH/NCC)" value={stats.partners} prefix={<UserOutlined />} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} loading={loading}>
            <Statistic title="Số lượng Hóa đơn" value={stats.invoices} prefix={<ShoppingCartOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} loading={loading}>
            <Statistic title="Số dư Tiền mặt (VNĐ)" value={stats.balance} precision={0} valueStyle={{ color: '#cf1322' }} prefix={<ArrowUpOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: '24px' }}>
        <Col xs={24} lg={16}>
          <Card 
            title="Xu hướng Doanh thu" 
            bordered={false} 
            loading={loading} 
            extra={
              <Radio.Group 
                value={timeRange} 
                onChange={(e) => setTimeRange(e.target.value)} 
                optionType="button" 
                buttonStyle="solid"
                size="small"
              >
                <Radio.Button value="Tháng">Tháng</Radio.Button>
                <Radio.Button value="Quý">Quý</Radio.Button>
                <Radio.Button value="Năm">Năm</Radio.Button>
              </Radio.Group>
            }
          >
            <div style={{ width: '100%', height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" />
                  <YAxis tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="Doanh thu" fill="#1677ff" radius={[4, 4, 0, 0]} maxBarSize={60} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Trạng thái Hóa đơn" bordered={false} loading={loading}>
            <div style={{ width: '100%', height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={invoiceStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                  >
                    {invoiceStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [`${value} Hóa đơn`, 'Số lượng']} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
