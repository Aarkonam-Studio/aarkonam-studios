/**
 * Aarkonam Studios — Administrative Routing & Control Configuration
 * 
 * Configurable base route for the administration terminal.
 * Default: /control-center
 */

export const ADMIN_BASE_PATH = (
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_ADMIN_BASE_ROUTE
    ? import.meta.env.VITE_ADMIN_BASE_ROUTE
    : '/control-center'
).replace(/\/+$/, ''); // Strip trailing slashes

export function adminRoute(subpath = '') {
  if (!subpath || subpath === '/') return ADMIN_BASE_PATH;
  const cleanSub = subpath.startsWith('/') ? subpath : `/${subpath}`;
  return `${ADMIN_BASE_PATH}${cleanSub}`;
}

export const ADMIN_NAV_MODULES = [
  { id: 'dashboard', label: '00 // DASHBOARD', path: adminRoute(''), permission: 'view_dashboard' },
  { id: 'games', label: '01 // GAMES', path: adminRoute('/games'), permission: 'view_content' },
  { id: 'projects', label: '02 // PROJECTS', path: adminRoute('/projects'), permission: 'view_content' },
  { id: 'homepage', label: '03 // HOMEPAGE', path: adminRoute('/homepage'), permission: 'view_content' },
  { id: 'team', label: '04 // TEAM', path: adminRoute('/team'), permission: 'view_content' },
  { id: 'enquiries', label: '05 // ENQUIRIES', path: adminRoute('/enquiries'), permission: 'manage_enquiries' },
  { id: 'media', label: '06 // MEDIA LIBRARY', path: adminRoute('/media'), permission: 'view_content' },
  { id: 'contact', label: '07 // CONTACT INFO', path: adminRoute('/contact'), permission: 'manage_contact' },
  { id: 'seo', label: '08 // SEO DIRECTIVES', path: adminRoute('/seo'), permission: 'manage_seo' },
  { id: 'announcements', label: '09 // ANNOUNCEMENTS', path: adminRoute('/announcements'), permission: 'manage_announcements' },
  { id: 'users', label: '10 // ACCESS & ROLES', path: adminRoute('/users'), permission: 'manage_users' },
  { id: 'settings', label: '11 // SYSTEM CORE', path: adminRoute('/settings'), permission: 'view_dashboard' }
];
