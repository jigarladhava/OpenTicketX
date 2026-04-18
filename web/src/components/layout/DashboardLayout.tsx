'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Layout, Menu, Avatar, Dropdown, Badge, theme } from 'antd';
import {
  DashboardOutlined,
  TagOutlined,
  TeamOutlined,
  FileTextOutlined,
  EnvironmentOutlined,
  ToolOutlined,
  AlertOutlined,
  DollarOutlined,
  BarChartOutlined,
  SettingOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/auth';
import { useNavigationStore } from '@/store/navigation';

const { Header, Sider, Content } = Layout;

const menuConfig = [
  { key: '/dashboard', icon: DashboardOutlined, label: 'Dashboard' },
  { key: '/tickets', icon: TagOutlined, label: 'Tickets' },
  { key: '/vendors', icon: TeamOutlined, label: 'Vendors' },
  { key: '/contracts', icon: FileTextOutlined, label: 'Contracts' },
  { key: '/sites', icon: EnvironmentOutlined, label: 'Sites' },
  { key: '/instruments', icon: ToolOutlined, label: 'Instruments' },
  { key: '/sla', icon: AlertOutlined, label: 'SLA Monitoring' },
  { key: '/penalties', icon: DollarOutlined, label: 'Penalties' },
  { key: '/reports', icon: BarChartOutlined, label: 'Reports' },
  { key: '/users', icon: UserOutlined, label: 'Users' },
  { key: '/settings', icon: SettingOutlined, label: 'Settings' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { token: themeToken } = theme.useToken();
  const startNavigation = useNavigationStore((s) => s.startNavigation);

  useEffect(() => {
    menuConfig.forEach((item) => router.prefetch(item.key));
  }, [router]);

  const menuItems = menuConfig.map((item) => ({
    key: item.key,
    icon: <item.icon />,
    label: <Link href={item.key}>{item.label}</Link>,
  }));

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key === pathname) return;
    startNavigation();
    router.push(key);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: 'Profile' },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true },
  ];

  const handleUserMenu = ({ key }: { key: string }) => {
    if (key === 'logout') handleLogout();
  };

  const selectedKey = menuConfig.find((item) => pathname?.startsWith(item.key))?.key ?? '/dashboard';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          background: themeToken.colorBgContainer,
          borderRight: `1px solid ${themeToken.colorBorderSecondary}`,
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? 0 : '0 24px',
            borderBottom: `1px solid ${themeToken.colorBorderSecondary}`,
          }}
        >
          <h2 style={{ margin: 0, fontSize: collapsed ? 16 : 18, fontWeight: 700, color: '#1A365D' }}>
            {collapsed ? 'MT' : 'Maintenance Tickets'}
          </h2>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ border: 'none', marginTop: 8 }}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 240, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: themeToken.colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${themeToken.colorBorderSecondary}`,
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {collapsed ? (
              <MenuUnfoldOutlined style={{ fontSize: 18, cursor: 'pointer' }} onClick={() => setCollapsed(false)} />
            ) : (
              <MenuFoldOutlined style={{ fontSize: 18, cursor: 'pointer' }} onClick={() => setCollapsed(true)} />
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Badge count={0} size="small">
              <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
            </Badge>
            <Dropdown menu={{ items: userMenuItems, onClick: handleUserMenu }} placement="bottomRight">
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#1A365D' }} />
                <span>{user ? `${user.firstName} ${user.lastName}` : 'User'}</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 24, minHeight: 280 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}
