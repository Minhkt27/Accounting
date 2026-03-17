import React, { useEffect, useState } from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import { ArrowUpOutlined, BankOutlined, ShoppingCartOutlined, UserOutlined } from '@ant-design/icons';
import api from '../../services/api';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    accounts: 0,
    partners: 0,
    invoices: 0,
    balance: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [acc, part, inv] = await Promise.all([
        api.get('master/accounts/'),
        api.get('master/partners/'),
        api.get('invoicing/invoices/')
      ]);
      setStats({
        accounts: acc.data.length,
        partners: part.data.length,
        invoices: inv.data.length,
        balance: 154000000 // Giả lập số dư
      });
    } catch (error) {
      console.error('Failed to fetch stats', error);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <h2 style={{ marginBottom: '24px' }}>Tổng quan Hệ thống Kế toán</h2>
      <Row gutter={16}>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="Tổng số Tài khoản"
              value={stats.accounts}
              prefix={<BankOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="Đối tác (KH/NCC)"
              value={stats.partners}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="Số lượng Hóa đơn"
              value={stats.invoices}
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="Số dư Tiền mặt (VNĐ)"
              value={stats.balance}
              precision={0}
              valueStyle={{ color: '#cf1322' }}
              prefix={<ArrowUpOutlined />}
              suffix=""
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: '24px' }}>
        <Col span={24}>
          <Card title="Hướng dẫn nhanh" bordered={false}>
            <p>1. <b>Master Data</b>: Quản lý Hệ thống tài khoản và Danh sách Khách hàng/Nhà cung cấp.</p>
            <p>2. <b>Nghiệp vụ</b>: Lập Hóa đơn (AR/AP), Phiếu Thu/Chi và Quản lý Tài sản cố định.</p>
            <p>3. <b>Sổ cái</b>: Xem các Bút toán (Journal Entries) được sinh tự động từ nghiệp vụ.</p>
            <p>4. <b>Báo cáo</b>: Xuất Bảng cân đối tài khoản và các sổ chi tiết.</p>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
