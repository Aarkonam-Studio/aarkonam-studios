import React, { useEffect } from 'react';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AdminAuthProvider } from './admin/context/AdminAuthContext';
import AdminProtectedRoute from './admin/components/AdminProtectedRoute';
import CookieConsent from './components/CookieConsent';
import { ADMIN_BASE_PATH, adminRoute } from './config/adminConfig';

// Public Pages
import Home from './pages/Home';
import Studio from './pages/Studio';
import Games from './pages/Games';
import GameDetail from './pages/GameDetail';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Team from './pages/Team';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';

// Legal & Compliance Pages
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import CookiePolicy from './pages/CookiePolicy';
import RefundPolicy from './pages/RefundPolicy';

// Admin Pages
import AdminLogin from './admin/pages/AdminLogin';
import AdminDashboard from './admin/pages/AdminDashboard';
import AdminGames from './admin/pages/AdminGames';
import AdminProjects from './admin/pages/AdminProjects';
import AdminHomepage from './admin/pages/AdminHomepage';
import AdminTeam from './admin/pages/AdminTeam';
import AdminEnquiries from './admin/pages/AdminEnquiries';
import AdminMedia from './admin/pages/AdminMedia';
import AdminContact from './admin/pages/AdminContact';
import AdminSEO from './admin/pages/AdminSEO';
import AdminAnnouncements from './admin/pages/AdminAnnouncements';
import AdminUsers from './admin/pages/AdminUsers';
import AdminSettings from './admin/pages/AdminSettings';

// Public & Security Styles
import './styles/design-tokens.css';
import './styles/global.css';
import './styles/navigation.css';
import './styles/footer.css';
import './styles/components.css';
import './styles/studio.css';
import './styles/games.css';
import './styles/projects.css';
import './styles/team.css';
import './styles/contact.css';
import './styles/legal.css';
import './styles/cookie-consent.css';

function AppRoutes() {
  const { currentPath, navigate } = useRouter();

  // Normalize path by stripping trailing slash (except for root '/')
  const normalizedPath =
    currentPath.length > 1 && currentPath.endsWith('/')
      ? currentPath.slice(0, -1)
      : currentPath;

  const lowerPath = normalizedPath.toLowerCase();

  // 1. Backward-compatible redirect from legacy /admin URLs to the new configurable route
  const legacyAdminPrefix = '/admin';
  if (lowerPath === legacyAdminPrefix || lowerPath.startsWith(`${legacyAdminPrefix}/`)) {
    const redirectedSub = lowerPath === legacyAdminPrefix ? '' : lowerPath.slice(legacyAdminPrefix.length);
    const targetPath = adminRoute(redirectedSub);
    return <LegacyAdminRedirect to={targetPath} />;
  }

  // 2. Dynamic Product Showcase Routes (Phase 2)
  if (lowerPath.startsWith('/games/')) {
    const slug = lowerPath.slice('/games/'.length);
    if (slug) return <GameDetail identifier={slug} />;
  }

  if (lowerPath.startsWith('/projects/')) {
    const slug = lowerPath.slice('/projects/'.length);
    if (slug) return <ProjectDetail identifier={slug} />;
  }

  // 3. Administrative Control Center Routes (Phase 3)
  if (lowerPath === adminRoute('/login')) {
    return <AdminLogin />;
  }

  if (lowerPath === adminRoute('') || lowerPath === adminRoute('/')) {
    return (
      <AdminProtectedRoute requiredPermission="view_dashboard" moduleName="DASHBOARD">
        <AdminDashboard />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/games')) {
    return (
      <AdminProtectedRoute requiredPermission="view_content" moduleName="GAMES MANAGEMENT">
        <AdminGames />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/projects')) {
    return (
      <AdminProtectedRoute requiredPermission="view_content" moduleName="PROJECTS MANAGEMENT">
        <AdminProjects />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/homepage')) {
    return (
      <AdminProtectedRoute requiredPermission="view_content" moduleName="HOMEPAGE TERMINAL">
        <AdminHomepage />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/team')) {
    return (
      <AdminProtectedRoute requiredPermission="view_content" moduleName="TEAM MANAGEMENT">
        <AdminTeam />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/enquiries')) {
    return (
      <AdminProtectedRoute requiredPermission="manage_enquiries" moduleName="TRANSMISSIONS & ENQUIRIES">
        <AdminEnquiries />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/media')) {
    return (
      <AdminProtectedRoute requiredPermission="view_content" moduleName="MEDIA LIBRARY">
        <AdminMedia />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/contact')) {
    return (
      <AdminProtectedRoute requiredPermission="manage_contact" moduleName="CONTACT DIRECTIVES">
        <AdminContact />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/seo')) {
    return (
      <AdminProtectedRoute requiredPermission="manage_seo" moduleName="SEO DIRECTIVES">
        <AdminSEO />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/announcements')) {
    return (
      <AdminProtectedRoute requiredPermission="manage_announcements" moduleName="ANNOUNCEMENT RELAY">
        <AdminAnnouncements />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/users')) {
    return (
      <AdminProtectedRoute requiredPermission="manage_users" moduleName="OPERATOR ACCESS & ROLES">
        <AdminUsers />
      </AdminProtectedRoute>
    );
  }

  if (lowerPath === adminRoute('/settings')) {
    return (
      <AdminProtectedRoute requiredPermission="view_dashboard" moduleName="SYSTEM CORE">
        <AdminSettings />
      </AdminProtectedRoute>
    );
  }

  // 4. Public Core Pages
  switch (lowerPath) {
    case '':
    case '/':
      return <Home />;
    case '/studio':
      return <Studio />;
    case '/games':
      return <Games />;
    case '/projects':
      return <Projects />;
    case '/team':
      return <Team />;
    case '/contact':
      return <Contact />;

    // Legal & Compliance Routes
    case '/privacy':
      return <PrivacyPolicy />;
    case '/terms':
      return <TermsOfService />;
    case '/cookies':
      return <CookiePolicy />;
    case '/refund':
      return <RefundPolicy />;

    // Catch-all 404
    default:
      return <NotFound />;
  }
}

function LegacyAdminRedirect({ to }) {
  const { navigate } = useRouter();
  useEffect(() => {
    navigate(to);
  }, [navigate, to]);

  return (
    <div className="login-screen-wrapper">
      <div className="login-panel-box" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
        <div className="spinner" style={{ margin: '0 auto 1.5rem auto' }} />
        <h2 className="hud-font" style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>
          ROUTING TO SECURE CONTROL CENTER...
        </h2>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AdminAuthProvider>
        {/* Accessibility Skip-to-Content Link */}
        <a href="#main-content" className="skip-to-content-link">
          Skip to main content
        </a>
        <AppRoutes />
        <CookieConsent />
      </AdminAuthProvider>
    </RouterProvider>
  );
}
