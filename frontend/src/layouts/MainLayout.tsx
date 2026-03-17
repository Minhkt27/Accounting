import React, { useState } from 'react';
import { Layout, Menu, theme, Dropdown, Avatar, message, Space } from 'antd';
import {
  DesktopOutlined,
  PieChartOutlined,
  BankOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useEffect } from 'react';
import type { MenuProps } from 'antd';

const { Header, Content, Footer, Sider } = Layout;

type MenuItem = {
  key: string;
  icon?: React.ReactNode;
  children?: MenuItem[];
  label: React.ReactNode;
};

function getItem(label: React.ReactNode, key: string, icon?: React.ReactNode, children?: MenuItem[]): MenuItem {
  return { key, icon, children, label } as MenuItem;
}

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [siderWidth, setSiderWidth] = useState(260);
  const [isResizing, setIsResizing] = useState(false);

  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState<any>(null);

  const startResizing = (e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault();
  };

  const stopResizing = () => {
    setIsResizing(false);
  };

  const resize = (e: MouseEvent) => {
    if (isResizing) {
      const newWidth = e.clientX;
      if (newWidth > 150 && newWidth < 500) {
        setSiderWidth(newWidth);
      }
    }
  };

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', resize);
      window.addEventListener('mouseup', stopResizing);
    } else {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    }
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing]);

  const menuItems: MenuItem[] = [
    getItem('Tổng quan', '/', <PieChartOutlined />),
    getItem('Danh mục (Master Data)', 'master', <DesktopOutlined />, [
      getItem('Hệ thống Tài khoản', '/master/accounts'),
      getItem('Danh sách Đối tượng', '/master/partners'),
    ]),
    getItem('Nghiệp vụ (Sub-ledgers)', 'sub', <ShoppingCartOutlined />, [
      getItem('Quản lý Hóa đơn (AR/AP)', '/sub-ledgers/invoices'),
      getItem('Quản lý thu chi', '/sub-ledgers/payments'),
      getItem('Tài sản cố định', '/sub-ledgers/fixed-assets'),
    ]),
    getItem('Kế toán Tổng hợp', 'gl', <BankOutlined />, [
      getItem('Sổ cái', '/gl/ledger'),
      getItem('Chứng từ gốc', '/gl/journal-entries'),
    ]),
    getItem('Báo cáo (Reports)', 'reports', <PieChartOutlined />, [
      getItem('Bảng cân đối tài khoản', '/reports/trial-balance'),
    ]),
    // Chỉ hiển thị Quản trị hệ thống cho ADMIN
    ...(currentUser?.role === 'ADMIN' ? [
      getItem('Quản trị hệ thống', 'admin_sys', <SettingOutlined />, [
        getItem('Quản lý người dùng', '/admin/users'),
      ])
    ] : []),
  ];

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('users/me/');
      setCurrentUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    message.success('Đã đăng xuất.');
    navigate('/login');
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      label: 'Thông tin cá nhân',
      icon: <UserOutlined />,
      onClick: () => navigate('/profile'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      label: 'Đăng xuất',
      icon: <LogoutOutlined />,
      danger: true,
      onClick: handleLogout,
    },
  ];

  const onMenuClick = (e: any) => {
    navigate(e.key);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        width={siderWidth} 
        collapsible 
        collapsed={collapsed} 
        onCollapse={(value) => setCollapsed(value)}
        style={{ 
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 1001
        }}
      >
        <div style={{ height: 32, margin: 16, background: 'rgba(255, 255, 255, 0.2)', borderRadius: 6 }} />
        <Menu 
            theme="dark" 
            defaultSelectedKeys={['/']} 
            mode="inline" 
            items={menuItems} 
            onClick={onMenuClick}
        />
        {/* Resizer Handle */}
        {!collapsed && (
          <div
            onMouseDown={startResizing}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: '4px',
              height: '100%',
              cursor: 'col-resize',
              zIndex: 100,
              backgroundColor: isResizing ? '#1890ff' : 'transparent',
              transition: 'background-color 0.2s',
            }}
          />
        )}
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : siderWidth, transition: isResizing ? 'none' : 'margin-left 0.2s' }}>
        <Header style={{ 
          padding: '0 24px', 
          background: colorBgContainer, 
          display: 'flex', 
          justifyContent: 'flex-end', 
          alignItems: 'center' 
        }}>
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} src={currentUser?.avatar} />
              <span style={{ fontWeight: 500 }}>{currentUser?.full_name || currentUser?.username || 'Người dùng'}</span>
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ margin: '0 16px' }}>
          <div style={{ margin: '16px 0' }} />
          <div style={{ padding: 24, minHeight: 360, background: colorBgContainer, borderRadius: borderRadiusLG }}>
            <Outlet />
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>
          Hệ thống Kế toán ©{new Date().getFullYear()} Created by Sen Architect
        </Footer>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
