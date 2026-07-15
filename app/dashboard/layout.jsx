import { getSessionUser } from '../../lib/auth';
import prisma from '../../lib/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import '../dashboard.css'; // Global dashboard styles
import {
  Droplet,
  Boxes,
  TrendingUp,
  Briefcase,
  FileText,
  LogOut,
  Bell,
} from 'lucide-react';

export default async function DashboardLayout({ children }) {
  // 1. Session Auth check on the server
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  // 2. Fetch unread notifications from DB for the header badge
  const unreadNotifications = await prisma.notification.findMany({
    where: { read: false, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  const sidebarLinks = [
    { label: 'Products Catalog', href: '/dashboard/products', icon: FileText, roles: ['Owner', 'Admin', 'Warehouse', 'Sales'] },
    { label: 'Categories Master', href: '/dashboard/categories', icon: Boxes, roles: ['Owner', 'Admin'] },
    { label: 'Brands Master', href: '/dashboard/brands', icon: Boxes, roles: ['Owner', 'Admin'] },
    { label: 'Inventory Management', href: '/dashboard/inventory', icon: Boxes, roles: ['Owner', 'Admin', 'Warehouse', 'Sales'] },
    { label: 'Purchases Intake', href: '/dashboard/purchases', icon: TrendingUp, roles: ['Owner', 'Admin', 'Accountant'] },
    { label: 'Suppliers', href: '/dashboard/suppliers', icon: Briefcase, roles: ['Owner', 'Admin', 'Accountant'] },
  ];

  // Filter links by user role
  const allowedLinks = sidebarLinks.filter(link => 
    user.role === 'Owner' || link.roles.includes(user.role)
  );

  return (
    <div className="kgn-dashboard-shell">
      {/* 1. Sidebar Navigation */}
      <aside className="kgn-dashboard-sidebar">
        <div className="kgn-sidebar-brand">
          <div className="kgn-brand-logo">
            <Droplet size={22} fill="white" />
          </div>
          <div className="kgn-brand-text">
            <h3>KGN Stock</h3>
            <span>Inventory Manager</span>
          </div>
        </div>

        <nav className="kgn-sidebar-nav">
          <ul>
            {allowedLinks.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <Link href={link.href} className="kgn-sidebar-link">
                    <Icon size={18} className="kgn-link-icon" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="kgn-sidebar-footer">
          <div className="kgn-user-quick-profile">
            <div className="kgn-avatar-fallback">
              {user.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div className="kgn-user-info">
              <h4>{user.name || 'User'}</h4>
              <span>{user.role}</span>
            </div>
          </div>
          
          <form action="/api/auth/logout" method="POST">
            <button type="submit" className="kgn-logout-btn-trigger">
              <LogOut size={16} /> Logout
            </button>
          </form>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <div className="kgn-dashboard-main">
        {/* Top Header */}
        <header className="kgn-dashboard-header">
          <div className="kgn-header-left">
            <h2>KGN Stock Management</h2>
            <div className="kgn-role-badge">{user.role} View</div>
          </div>

          <div className="kgn-header-right">
            {/* Notifications Dropdown Trigger */}
            <div className="kgn-header-notification-wrapper">
              <button className="kgn-header-notification-btn">
                <Bell size={20} />
                {unreadNotifications.length > 0 && (
                  <span className="kgn-notification-badge">{unreadNotifications.length}</span>
                )}
              </button>
              
              {/* Notification Overlay List */}
              <div className="kgn-notification-popover">
                <div className="kgn-notification-popover-header">
                  <h4>Alert Center</h4>
                  <span>{unreadNotifications.length} New Alerts</span>
                </div>
                <div className="kgn-notification-popover-body">
                  {unreadNotifications.length === 0 ? (
                    <p className="kgn-no-alerts">No pending warnings</p>
                  ) : (
                    unreadNotifications.map((notif) => (
                      <div key={notif.id} className={`kgn-alert-item ${notif.type.toLowerCase()}`}>
                        <h5>{notif.title}</h5>
                        <p>{notif.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="kgn-header-profile">
              <div className="kgn-profile-details">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>
              <div className="kgn-avatar-large">
                {user.name ? user.name[0].toUpperCase() : 'U'}
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Dynamic Route Page Body */}
        <main className="kgn-dashboard-body-content">
          {children}
        </main>
      </div>
    </div>
  );
}
