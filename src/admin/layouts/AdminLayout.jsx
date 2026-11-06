import React, { useState, useEffect } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useRouter } from '../../context/RouterContext';
import { store, subscribeToStore } from '../../services/storeService';
import { ADMIN_BASE_PATH, adminRoute, ADMIN_NAV_MODULES } from '../../config/adminConfig';
import '../styles/admin.css';

export default function AdminLayout({ children, currentModule = 'dashboard', moduleName = 'DASHBOARD' }) {
  const { user, isAuthenticated, logout, can } = useAdminAuth();
  const { navigate, currentPath } = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clockTime, setClockTime] = useState('--:--');
  const [newEnquiryCount, setNewEnquiryCount] = useState(0);

  // Guard: if not authenticated, redirect to login terminal
  useEffect(() => {
    if (!isAuthenticated) {
      navigate(adminRoute('/login'));
    }
  }, [isAuthenticated, navigate]);

  // Real-time clock and inquiries counter
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClockTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);

    const updateCounts = () => {
      const list = store.getEnquiries();
      const unread = list.filter((e) => e.status === 'new').length;
      setNewEnquiryCount(unread);
    };
    updateCounts();
    const unsub = subscribeToStore(updateCounts);

    return () => {
      clearInterval(timer);
      unsub();
    };
  }, []);

  const navItems = ADMIN_NAV_MODULES.map((mod) => ({
    ...mod,
    badge: mod.id === 'enquiries' ? newEnquiryCount : undefined
  }));

  if (!isAuthenticated) return null;

  return (
    <div className="admin-viewport">
      {/* Mobile/Tablet Desktop-Only Advisory Enclave (Phase 4 Specification) */}
      <div className="admin-mobile-notice-overlay" aria-live="polite">
        <div className="admin-mobile-notice-card">
          <div className="terminal-hud-icon">🖥</div>
          <div className="hud-badge gold-accent">DESKTOP WORKSTATION REQUIRED</div>
          <h2 className="notice-title hud-font">ADMIN CONTROL CENTER</h2>
          <p className="notice-lead">
            The Aarkonam Administrative Control Center is engineered exclusively for desktop and high-resolution terminal workstations.
          </p>
          <p className="notice-detail">
            Data visualization pipelines, encrypted security audit streams, and asset authoring suites are restricted on mobile viewports to prevent operational corruption.
          </p>
          <div className="notice-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/')}
            >
              RETURN TO PUBLIC PORTAL ↗
            </button>
          </div>
          <span className="notice-tagline hud-font">AARKONAM STUDIOS // OPERATIONAL SECURITY PROTOCOL</span>
        </div>
      </div>

      {/* Sidebar Overlay for mobile drawers */}
      {sidebarOpen && (
        <div
          className="mobile-drawer-overlay drawer-visible"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Admin Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <img
              src="/icons/aarkonam-emblem.png"
              alt="Aarkonam Directorate"
              className="sidebar-emblem"
            />
            <span className="sidebar-brand-text">AARKONAM CMS</span>
          </div>
          <span className="sidebar-badge">{user?.role?.toUpperCase()}</span>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">CONTROL CENTER</div>
          {navItems.map((item) => {
            const hasAccess = can(item.permission);
            if (!hasAccess && item.permission === 'manage_users') return null;

            const isActive =
              currentPath === item.path ||
              (item.path !== ADMIN_BASE_PATH && currentPath.startsWith(item.path));

            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setSidebarOpen(false);
                  navigate(item.path);
                }}
              >
                <span>{item.label}</span>
                {item.badge > 0 && <span className="nav-badge-pill">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-mini-profile">
            <span className="user-name-label">{user?.name}</span>
            <span className="user-role-badge">{user?.title}</span>
          </div>
          <button
            type="button"
            className="btn-sidebar-logout"
            onClick={logout}
            title="Terminate operator session"
          >
            DISCONNECT
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle admin navigation"
            >
              ☰
            </button>
            <div className="admin-breadcrumbs">
              <span>ADMIN TERMINAL</span>
              <span className="breadcrumb-sep">/</span>
              <span className="breadcrumb-current">{moduleName}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="topbar-clock hud-font">{clockTime}</span>
            <button
              type="button"
              className="public-portal-link"
              onClick={() => navigate('/')}
            >
              <span>VIEW PUBLIC PORTAL</span>
              <span>↗</span>
            </button>
          </div>
        </header>

        <main className="admin-page-content">{children}</main>
      </div>
    </div>
  );
}
