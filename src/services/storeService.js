import { gamesData } from '../data/games';
import { projectsData } from '../data/projects';
import { teamMembers } from '../data/team';
import { sanitizePlainText } from './securityService.js';
import { db, isFirebaseConfigured } from './firebase';
import { collection, doc, getDoc, getDocs, query, where, setDoc, deleteDoc } from 'firebase/firestore';

export function isValidHttpUrl(string) {
  if (!string || typeof string !== 'string') return false;
  try {
    const url = new URL(string.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

export function normalizeGame(g) {
  if (!g) return null;
  return {
    ...g,
    slug: g.slug || g.id,
    shortDescription: g.shortDescription || g.tagline || (g.description ? g.description.slice(0, 160) : ''),
    fullDescription: g.fullDescription || g.description || '',
    technologies: Array.isArray(g.technologies) ? g.technologies : (Array.isArray(g.techStack) ? g.techStack : []),
    platforms: Array.isArray(g.platforms) ? g.platforms : ['PC'],
    features: Array.isArray(g.features) ? g.features : [],
    gallery: Array.isArray(g.gallery) && g.gallery.length > 0 ? g.gallery : (g.image ? [g.image] : []),
    externalUrl: g.externalUrl || '',
    releaseInfo: g.releaseInfo || '',
    gameplayInfo: g.gameplayInfo || '',
    loreSnippet: g.loreSnippet || '',
    status: g.status || 'In Development'
  };
}

export function normalizeProject(p) {
  if (!p) return null;
  return {
    ...p,
    slug: p.slug || p.id,
    shortDescription: p.shortDescription || p.scope || (p.description ? p.description.slice(0, 160) : ''),
    fullDescription: p.fullDescription || p.description || '',
    technologies: Array.isArray(p.technologies) ? p.technologies : (Array.isArray(p.techStack) ? p.techStack : []),
    features: Array.isArray(p.features) ? p.features : [],
    gallery: Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : (p.image ? [p.image] : []),
    externalUrl: p.externalUrl || '',
    problemSolved: p.problemSolved || '',
    detailedContent: p.detailedContent || '',
    category: p.category || 'SYSTEMS & SOFTWARE',
    status: p.status || 'Active'
  };
}

async function persistToFirestore(collName, docId, data) {
  if (!isFirebaseConfigured || !db) return;
  try {
    // Upsert by document ID: re-saving a record never creates a duplicate.
    await setDoc(doc(db, collName, docId), data, { merge: true });
  } catch (err) {
    console.warn(`[Aarkonam Store] Firestore write failed for ${collName}/${docId}:`, err?.message || err);
  }
}

async function removeFromFirestore(collName, docId) {
  if (!isFirebaseConfigured || !db) return;
  try {
    await deleteDoc(doc(db, collName, docId));
  } catch (err) {
    console.warn(`[Aarkonam Store] Firestore delete failed for ${collName}/${docId}:`, err?.message || err);
  }
}

const STORAGE_KEY_PREFIX = 'ark_cms_';

function deepSanitize(val) {
  if (typeof val === 'string') {
    return sanitizePlainText(val, 10000);
  }
  if (Array.isArray(val)) {
    return val.map(deepSanitize);
  }
  if (val && typeof val === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(val)) {
      cleaned[k] = deepSanitize(v);
    }
    return cleaned;
  }
  return val;
}

function getStored(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error(`[Aarkonam Store] Read error for ${key}:`, err);
    return fallback;
  }
}

function setStored(key, value) {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = deepSanitize(value);
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${key}`, JSON.stringify(sanitized));
    notifySubscribers();
  } catch (err) {
    console.error(`[Aarkonam Store] Write error for ${key}:`, err);
  }
}

// Event subscribers for real-time reactivity across components
const subscribers = new Set();
export function subscribeToStore(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}
function notifySubscribers() {
  subscribers.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.error('[Aarkonam Store] Subscriber notification error:', e);
    }
  });
}

// -----------------------------------------------------------------------------
// INITIAL SEED DATA BUILDERS
// -----------------------------------------------------------------------------

const initialGames = gamesData.map((g, idx) => ({
  ...g,
  slug: g.slug || g.id,
  shortDescription: g.shortDescription || g.tagline,
  fullDescription: g.fullDescription || g.description,
  heroImage: g.image,
  coverImage: g.image,
  published: true,
  featured: idx === 0,
  sortOrder: idx + 1,
  seoTitle: `${g.title} | Official Aarkonam Realm`,
  seoDescription: (g.shortDescription || g.description || '').slice(0, 155),
  createdAt: '2026-03-01T10:00:00.000Z',
  updatedAt: new Date().toISOString()
}));

const initialProjects = projectsData.map((p, idx) => ({
  ...p,
  slug: p.slug || p.id,
  shortDescription: p.shortDescription || p.scope,
  fullDescription: p.fullDescription || p.description,
  coverImage: p.image,
  heroImage: p.image,
  published: true,
  featured: idx === 0,
  sortOrder: idx + 1,
  technologies: p.technologies || p.techStack,
  seoTitle: `${p.title} | Aarkonam Systems`,
  seoDescription: (p.shortDescription || p.description || '').slice(0, 155),
  createdAt: '2026-03-01T10:00:00.000Z',
  updatedAt: new Date().toISOString()
}));

const initialTeam = teamMembers.map((m, idx) => ({
  ...m,
  shortBio: m.division,
  biography: m.focus,
  portrait: '/icons/aarkonam-emblem.png',
  published: true,
  sortOrder: idx + 1,
  socialLinks: [],
  createdAt: '2026-01-15T09:00:00.000Z',
  updatedAt: new Date().toISOString()
}));

const initialMedia = [
  {
    id: 'm-wordmark',
    name: 'aarkonam-wordmark.png',
    path: '/images/aarkonam-wordmark.png',
    type: 'image/png',
    category: 'Branding',
    size: '712 KB',
    dimensions: '1672 × 380',
    alt: 'Aarkonam Studios Official Wordmark'
  },
  {
    id: 'm-emblem',
    name: 'aarkonam-emblem.png',
    path: '/icons/aarkonam-emblem.png',
    type: 'image/png',
    category: 'Branding',
    size: '322 KB',
    dimensions: '512 × 512',
    alt: 'Aarkonam Geometric Studio Insignia'
  },
  {
    id: 'm-home-bg',
    name: 'home-background.png',
    path: '/images/home-background.png',
    type: 'image/png',
    category: 'Environments',
    size: '3.2 MB',
    dimensions: '1672 × 941',
    alt: 'Neo-Aarkonam Metropolis Skyline'
  },
  {
    id: 'm-grand-archive',
    name: 'studio-grand-archive.png',
    path: '/images/studio-grand-archive.png',
    type: 'image/png',
    category: 'Environments',
    size: '806 KB',
    dimensions: '768 × 432',
    alt: 'The Grand Emerald Archives'
  },
  {
    id: 'm-flagship',
    name: 'game-emerald-flagship.jpg',
    path: '/images/game-emerald-flagship.jpg',
    type: 'image/jpeg',
    category: 'Realms',
    size: '390 KB',
    dimensions: '1024 × 512',
    alt: 'The Emerald Galleon Dreadnought'
  },
  {
    id: 'm-citadel',
    name: 'game-gothic-citadel.jpg',
    path: '/images/game-gothic-citadel.jpg',
    type: 'image/jpeg',
    category: 'Realms',
    size: '366 KB',
    dimensions: '1024 × 574',
    alt: 'Sanctum of the Void Dark Citadel'
  },
  {
    id: 'm-metropolis',
    name: 'game-coastal-metropolis.jpg',
    path: '/images/game-coastal-metropolis.jpg',
    type: 'image/jpeg',
    category: 'Realms',
    size: '355 KB',
    dimensions: '1024 × 576',
    alt: 'Aetheria Coastal Sunset Metropolis'
  },
  {
    id: 'm-dusk',
    name: 'game-neo-aarkonam-dusk.jpg',
    path: '/images/game-neo-aarkonam-dusk.jpg',
    type: 'image/jpeg',
    category: 'Systems',
    size: '469 KB',
    dimensions: '1024 × 576',
    alt: 'World Engine Urban Traffic Simulation'
  }
];

const initialHomepage = {
  heroEyebrow: 'INDEPENDENT CREATIVE STUDIO',
  heroTitle: 'AARKONAM',
  heroSubtitle: 'S T U D I O S',
  heroTagline: 'BUILDING WORLDS BEYOND THE SCREEN',
  heroSubnote: 'GAMES · SOFTWARE · EXPERIMENTAL TECHNOLOGY',
  backgroundImage: '/images/home-background.png',
  featuredGameId: 'leviathan-emerald-odyssey',
  featuredProjectId: 'aarkonam-world-engine',
  radarStatus: 'ONLINE',
  radarCoordinates: '18.5204° N  73.8567° E'
};

const initialContact = {
  publicEmail: 'contact@aarkonamstudios.placeholder',
  businessEmail: 'executive@aarkonamstudios.placeholder',
  headquarters: 'Pune, Maharashtra, India',
  coordinates: '18.5204° N, 73.8567° E',
  responseWindow: '24 — 48 Business Hours',
  encryptionStatus: 'TLS 1.3 / AES-256 Protocol',
  inquiryNotice: 'All mutual proprietary concepts are treated under bilateral NDA standards upon request.'
};

const initialSEO = {
  siteTitle: 'Aarkonam Studios | Building Worlds Beyond the Screen',
  siteDescription: 'Independent game development, interactive simulation, and next-generation creative technology studio based in India.',
  canonicalDomain: 'https://aarkonamstudios.com',
  ogImage: '/images/home-background.png',
  robots: 'index, follow',
  twitterHandle: '@aarkonam_dev'
};

const initialAnnouncements = [
  {
    id: 'ann-1',
    title: 'STUDIO DIRECTIVE // PRODUCTION INITIALIZATION',
    message: 'Leviathan: Emerald Odyssey has commenced core mechanical integration on next-gen platforms.',
    type: 'intel',
    placement: 'sitewide-banner',
    published: true,
    startsAt: '2026-10-01',
    endsAt: '2026-12-31',
    createdAt: '2026-10-01T08:00:00.000Z'
  }
];

const initialUsers = [
  {
    id: 'usr-1',
    name: 'Safin Mulani',
    email: 'director@aarkonam.internal',
    role: 'owner',
    title: 'Chief Executive Officer',
    active: true,
    lastLogin: '2026-10-22T14:15:00.000Z'
  },
  {
    id: 'usr-2',
    name: 'Mohd Sumair',
    email: 'cto@aarkonam.internal',
    role: 'admin',
    title: 'Chief Technology Officer',
    active: true,
    lastLogin: '2026-10-21T18:30:00.000Z'
  },
  {
    id: 'usr-3',
    name: 'Adeba Firdous',
    email: 'finance@aarkonam.internal',
    role: 'editor',
    title: 'Chief Financial Officer',
    active: true,
    lastLogin: '2026-10-20T11:45:00.000Z'
  },
  {
    id: 'usr-4',
    name: 'Compliance Auditor',
    email: 'auditor@aarkonam.internal',
    role: 'viewer',
    title: 'Security Reviewer',
    active: true,
    lastLogin: '2026-10-18T09:20:00.000Z'
  }
];

const initialEnquiries = [
  {
    id: 'ARK-2026-9041',
    name: 'Marcus Sterling',
    email: 'm.sterling@celestial-games.io',
    organization: 'Celestial Interactive Group',
    inquiryType: 'Business & Publishing Partnership',
    projectTitle: 'Leviathan Co-Publishing & Distribution',
    budgetRange: '$500,000+',
    message: 'Requesting an executive briefing regarding co-development and multi-platform distribution rights for Leviathan: Emerald Odyssey across European and North American territories.',
    status: 'in-review',
    notes: ['Initial review approved by CEO office. NDA requested.', 'Forwarded to Adeba Firdous for financial structure evaluation.'],
    timestamp: '2026-10-21T15:32:00.000Z',
    clientOrigin: 'https://aarkonamstudios.com/contact'
  },
  {
    id: 'ARK-2026-8812',
    name: 'Dr. Aris Thorne',
    email: 'thorne@neural-dynamics.tech',
    organization: 'Neural Dynamics Labs',
    inquiryType: 'AI & Autonomous Research Collaboration',
    projectTitle: 'Sentinel Behavioral Heuristics Evaluation',
    budgetRange: '$150,000 — $500,000',
    message: 'We are seeking licensing terms for the Sentinel memory retention framework to evaluate in autonomous tactical NPC simulation environments.',
    status: 'new',
    notes: ['Automated validation passed.'],
    timestamp: '2026-10-22T08:14:00.000Z',
    clientOrigin: 'https://aarkonamstudios.com/contact'
  }
];

const initialAuditLogs = [
  {
    id: 'log-1',
    timestamp: '2026-10-22T14:15:20.000Z',
    actorName: 'Safin Mulani (Owner)',
    action: 'ADMIN_SIGN_IN',
    entityType: 'AUTH',
    entityId: 'director@aarkonam.internal',
    details: 'Authenticated successfully through terminal access clearance.'
  },
  {
    id: 'log-2',
    timestamp: '2026-10-22T14:22:10.000Z',
    actorName: 'Safin Mulani (Owner)',
    action: 'SYSTEM_SETTINGS_UPDATE',
    entityType: 'SETTINGS',
    entityId: 'system_core',
    details: 'Verified Emerald Noir telemetry status and node routes.'
  }
];

// -----------------------------------------------------------------------------
// STORE ACCESSORS & MUTATORS
// -----------------------------------------------------------------------------

export const store = {
  // Games
  getGames() {
    const raw = getStored('games', initialGames);
    return raw.map(normalizeGame);
  },
  getPublishedGames() {
    return this.getGames().filter((g) => g.published !== false);
  },
  getGameByIdOrSlug(idOrSlug) {
    if (!idOrSlug) return null;
    const clean = idOrSlug.trim().toLowerCase();
    const all = this.getGames();
    return all.find((g) => (g.slug && g.slug.toLowerCase() === clean) || (g.id && g.id.toLowerCase() === clean)) || null;
  },
  saveGame(game) {
    const games = this.getGames();
    const index = games.findIndex((g) => g.id === game.id);
    
    // Validate external URL if provided
    let cleanUrl = (game.externalUrl || '').trim();
    if (cleanUrl && !isValidHttpUrl(cleanUrl)) {
      cleanUrl = '';
    }

    const updated = normalizeGame({
      ...game,
      externalUrl: cleanUrl,
      updatedAt: new Date().toISOString()
    });
    if (index >= 0) {
      games[index] = updated;
    } else {
      updated.createdAt = new Date().toISOString();
      games.unshift(updated);
    }
    setStored('games', games);
    persistToFirestore('games', updated.id, updated);
    return updated;
  },
  deleteGame(id) {
    const games = this.getGames().filter((g) => g.id !== id);
    setStored('games', games);
    removeFromFirestore('games', id);
  },

  // Projects
  getProjects() {
    const raw = getStored('projects', initialProjects);
    return raw.map(normalizeProject);
  },
  getPublishedProjects() {
    return this.getProjects().filter((p) => p.published !== false);
  },
  getProjectByIdOrSlug(idOrSlug) {
    if (!idOrSlug) return null;
    const clean = idOrSlug.trim().toLowerCase();
    const all = this.getProjects();
    return all.find((p) => (p.slug && p.slug.toLowerCase() === clean) || (p.id && p.id.toLowerCase() === clean)) || null;
  },
  saveProject(project) {
    const projects = this.getProjects();
    const index = projects.findIndex((p) => p.id === project.id);

    // Validate external URL if provided
    let cleanUrl = (project.externalUrl || '').trim();
    if (cleanUrl && !isValidHttpUrl(cleanUrl)) {
      cleanUrl = '';
    }

    const updated = normalizeProject({
      ...project,
      externalUrl: cleanUrl,
      updatedAt: new Date().toISOString()
    });
    if (index >= 0) {
      projects[index] = updated;
    } else {
      updated.createdAt = new Date().toISOString();
      projects.unshift(updated);
    }
    setStored('projects', projects);
    persistToFirestore('projects', updated.id, updated);
    return updated;
  },
  deleteProject(id) {
    const projects = this.getProjects().filter((p) => p.id !== id);
    setStored('projects', projects);
    removeFromFirestore('projects', id);
  },

  // Team
  getTeam() {
    return getStored('team', initialTeam);
  },
  getPublishedTeam() {
    return this.getTeam().filter((t) => t.published !== false);
  },
  saveTeamMember(member) {
    const team = this.getTeam();
    const index = team.findIndex((t) => t.id === member.id);
    const updated = {
      ...member,
      updatedAt: new Date().toISOString()
    };
    if (index >= 0) {
      team[index] = updated;
    } else {
      updated.createdAt = new Date().toISOString();
      team.push(updated);
    }
    setStored('team', team);
    persistToFirestore('teamMembers', updated.id, updated);
    return updated;
  },
  deleteTeamMember(id) {
    const team = this.getTeam().filter((t) => t.id !== id);
    setStored('team', team);
    removeFromFirestore('teamMembers', id);
  },

  // Enquiries
  getEnquiries() {
    return getStored('enquiries', initialEnquiries);
  },
  addEnquiry(enquiry) {
    const enquiries = this.getEnquiries();
    const newRecord = {
      id: `ARK-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toISOString(),
      status: 'new',
      notes: [],
      ...enquiry
    };
    enquiries.unshift(newRecord);
    setStored('enquiries', enquiries);
    this.logAudit('ENQUIRY_RECEIVED', 'ENQUIRY', newRecord.id, `Inquiry from ${newRecord.name} (${newRecord.email})`);
    persistToFirestore('enquiries', newRecord.id, newRecord);
    return newRecord;
  },
  updateEnquiryEmailStatus(id, emailStatus, emailMetadata = null) {
    const enquiries = this.getEnquiries();
    const target = enquiries.find((e) => e.id === id);
    if (!target) return null;
    target.emailStatus = emailStatus;
    if (emailMetadata) {
      target.emailMetadata = emailMetadata;
    }
    target.updatedAt = new Date().toISOString();
    setStored('enquiries', enquiries);
    persistToFirestore('enquiries', target.id, target);
    return target;
  },
  updateEnquiryStatus(id, status, newNote) {
    const enquiries = this.getEnquiries();
    const target = enquiries.find((e) => e.id === id);
    if (!target) return null;
    target.status = status;
    target.updatedAt = new Date().toISOString();
    if (newNote && newNote.trim()) {
      target.notes = target.notes || [];
      target.notes.unshift(`[${new Date().toLocaleDateString()}] ${newNote.trim()}`);
    }
    setStored('enquiries', enquiries);
    this.logAudit('ENQUIRY_STATUS_CHANGE', 'ENQUIRY', id, `Status updated to ${status}`);
    persistToFirestore('enquiries', target.id, target);
    return target;
  },
  deleteEnquiry(id) {
    const enquiries = this.getEnquiries().filter((e) => e.id !== id);
    setStored('enquiries', enquiries);
    this.logAudit('ENQUIRY_DELETED', 'ENQUIRY', id, 'Inquiry record permanently purged.');
    removeFromFirestore('enquiries', id);
  },

  // Media Library
  getMedia() {
    return getStored('media', initialMedia);
  },
  addMedia(item) {
    const media = this.getMedia();
    const newMedia = {
      id: `m-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...item
    };
    media.unshift(newMedia);
    setStored('media', media);
    this.logAudit('MEDIA_UPLOAD', 'MEDIA', newMedia.name, `New asset registered: ${newMedia.name}`);
    return newMedia;
  },
  deleteMedia(id) {
    const media = this.getMedia().filter((m) => m.id !== id);
    setStored('media', media);
    this.logAudit('MEDIA_DELETE', 'MEDIA', id, 'Media asset record deleted.');
  },

  // Homepage Settings
  getHomepage() {
    return getStored('homepage', initialHomepage);
  },
  saveHomepage(data) {
    const current = this.getHomepage();
    const updated = { ...current, ...data, updatedAt: new Date().toISOString() };
    setStored('homepage', updated);
    this.logAudit('HOMEPAGE_UPDATE', 'HOMEPAGE', 'root', 'Homepage terminal content modified.');
    persistToFirestore('siteSettings', 'homepage', updated);
    return updated;
  },

  // Public Contact Details
  getContact() {
    return getStored('contact', initialContact);
  },
  saveContact(data) {
    const current = this.getContact();
    const updated = { ...current, ...data, updatedAt: new Date().toISOString() };
    setStored('contact', updated);
    this.logAudit('CONTACT_INFO_UPDATE', 'CONTACT', 'directives', 'Public contact details updated.');
    persistToFirestore('siteSettings', 'contact', updated);
    return updated;
  },

  // SEO
  getSEO() {
    return getStored('seo', initialSEO);
  },
  saveSEO(data) {
    const current = this.getSEO();
    const updated = { ...current, ...data, updatedAt: new Date().toISOString() };
    setStored('seo', updated);
    this.logAudit('SEO_UPDATE', 'SEO', 'metadata', 'Site-wide SEO & meta directives updated.');
    persistToFirestore('siteSettings', 'seo', updated);
    return updated;
  },

  // Announcements
  getAnnouncements() {
    return getStored('announcements', initialAnnouncements);
  },
  getActiveAnnouncement() {
    const all = this.getAnnouncements();
    return all.find((a) => a.published !== false);
  },
  saveAnnouncement(ann) {
    const list = this.getAnnouncements();
    const index = list.findIndex((a) => a.id === ann.id);
    const updated = {
      ...ann,
      updatedAt: new Date().toISOString()
    };
    if (index >= 0) {
      list[index] = updated;
    } else {
      updated.id = `ann-${Date.now()}`;
      updated.createdAt = new Date().toISOString();
      list.unshift(updated);
    }
    setStored('announcements', list);
    this.logAudit('ANNOUNCEMENT_SAVE', 'ANNOUNCEMENT', updated.id, `Saved announcement: ${updated.title}`);
    persistToFirestore('announcements', updated.id, updated);
    return updated;
  },
  deleteAnnouncement(id) {
    const list = this.getAnnouncements().filter((a) => a.id !== id);
    setStored('announcements', list);
    this.logAudit('ANNOUNCEMENT_DELETE', 'ANNOUNCEMENT', id, 'Announcement record removed.');
    removeFromFirestore('announcements', id);
  },

  // Users & Roles
  getUsers() {
    return getStored('users', initialUsers);
  },
  saveUser(user) {
    const users = this.getUsers();
    const index = users.findIndex((u) => u.id === user.id || u.email === user.email);
    const updated = {
      ...user,
      updatedAt: new Date().toISOString()
    };
    if (index >= 0) {
      // Prevent demoting the last owner
      const current = users[index];
      if (current.role === 'owner' && updated.role !== 'owner') {
        const ownerCount = users.filter((u) => u.role === 'owner').length;
        if (ownerCount <= 1) {
          throw new Error('Action aborted: cannot demote the sole remaining Owner.');
        }
      }
      users[index] = updated;
    } else {
      updated.id = user.id || `usr-${Date.now()}`;
      updated.createdAt = new Date().toISOString();
      users.push(updated);
    }
    setStored('users', users);
    this.logAudit('USER_UPDATE', 'USER', updated.email, `User profile/role updated to ${updated.role}`);
    const roleUid = updated.uid || updated.id;
    if (roleUid && !roleUid.startsWith('usr-')) {
      persistToFirestore('adminRoles', roleUid, {
        role: updated.role,
        active: updated.active !== false,
        email: updated.email,
        name: updated.name,
        title: updated.title
      });
    }
    return updated;
  },
  deleteUser(id) {
    const users = this.getUsers();
    const target = users.find((u) => u.id === id);
    if (!target) return;
    if (target.role === 'owner') {
      const ownerCount = users.filter((u) => u.role === 'owner').length;
      if (ownerCount <= 1) {
        throw new Error('Action aborted: cannot delete the sole remaining Owner.');
      }
    }
    const filtered = users.filter((u) => u.id !== id);
    setStored('users', filtered);
    this.logAudit('USER_DELETE', 'USER', id, `User account ${target.email} purged.`);
    const roleUid = target.uid || target.id;
    if (roleUid && !roleUid.startsWith('usr-')) {
      removeFromFirestore('adminRoles', roleUid);
    }
  },

  // Audit Logs
  getAuditLogs() {
    return getStored('auditLogs', initialAuditLogs);
  },
  logAudit(action, entityType, entityId, details, actorName = 'Admin Directorate') {
    const logs = this.getAuditLogs();
    const logEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      actorName,
      action,
      entityType,
      entityId: String(entityId),
      details
    };
    logs.unshift(logEntry);
    if (logs.length > 250) logs.length = 250; // Cap log length
    setStored('auditLogs', logs);
    persistToFirestore('auditLogs', logEntry.id, logEntry);
    return logEntry;
  },
  clearAuditLogs() {
    setStored('auditLogs', []);
  }
};

// -----------------------------------------------------------------------------
// FIRESTORE READS (public detail pages)
// -----------------------------------------------------------------------------

/**
 * Read a single document from Firestore by document ID or slug.
 * Returns { status: 'ok' | 'not-found' | 'error' | 'unavailable', data, error }.
 * A genuine read failure returns status 'error' — never a silently empty result.
 */
async function fetchFromFirestore(collName, { id, slug } = {}) {
  if (!isFirebaseConfigured || !db) {
    return { status: 'unavailable', data: null };
  }

  try {
    // 1. Try document ID first.
    if (id) {
      const snap = await getDoc(doc(db, collName, id));
      if (snap.exists()) {
        return { status: 'ok', data: { id: snap.id, ...snap.data() } };
      }
    }

    // 2. Then try slug field query (slugs are not assumed to equal doc IDs).
    if (slug) {
      const q = query(collection(db, collName), where('slug', '==', slug));
      const qs = await getDocs(q);
      if (!qs.empty) {
        const d = qs.docs[0];
        return { status: 'ok', data: { id: d.id, ...d.data() } };
      }
    }

    return { status: 'not-found', data: null };
  } catch (err) {
    console.error(`[Aarkonam Store] Firestore read failed for ${collName}:`, err?.message || err);
    return { status: 'error', data: null, error: err };
  }
}

/**
 * Fetch one game for the public detail page. Checks Firestore first for newer
 * content, and falls back to local seed data if not found or unavailable.
 */
export async function fetchGame(params) {
  const res = await fetchFromFirestore('games', params);
  // Firestore success or a hard read failure are returned as-is. Seed fallback
  // is only used when the record is absent from Firestore ('not-found') or when
  // Firestore is genuinely unavailable ('unavailable') — never to mask an error.
  if (res.status === 'ok' || res.status === 'error') {
    return res;
  }
  const seed = store.getGameByIdOrSlug(params?.id || params?.slug);
  if (seed) {
    return { status: 'ok', data: seed };
  }
  return res;
}

/**
 * Fetch one project for the public detail page. Checks Firestore first for newer
 * content, and falls back to local seed data if not found or unavailable.
 */
export async function fetchProject(params) {
  const res = await fetchFromFirestore('projects', params);
  // Same policy as fetchGame.
  if (res.status === 'ok' || res.status === 'error') {
    return res;
  }
  const seed = store.getProjectByIdOrSlug(params?.id || params?.slug);
  if (seed) {
    return { status: 'ok', data: seed };
  }
  return res;
}

/**
 * Fetch all published documents of a collection for a public listing.
 * Returns { status: 'ok' | 'error' | 'unavailable', data, error }.
 * A genuine read failure returns 'error' — never a silently empty result.
 */
async function fetchPublishedFromFirestore(collName, normalize) {
  if (!isFirebaseConfigured || !db) {
    return { status: 'unavailable', data: null };
  }

  try {
    const q = query(collection(db, collName), where('published', '==', true));
    const qs = await getDocs(q);
    const items = qs.docs.map((d) => normalize({ id: d.id, ...d.data() })).filter(Boolean);
    return { status: 'ok', data: items };
  } catch (err) {
    console.error(`[Aarkonam Store] Firestore published read failed for ${collName}:`, err?.message || err);
    return { status: 'error', data: null, error: err };
  }
}

/**
 * Fetch published games for the public Games listing.
 * Uses live Firestore records when available; falls back to local seed data
 * when Firestore is unseeded, offline, or unavailable.
 */
export async function fetchPublishedGames() {
  const res = await fetchPublishedFromFirestore('games', normalizeGame);
  // Fall back to local seed data ONLY when Firestore is genuinely unavailable
  // (not configured / operating offline). A successful Firestore read that
  // returns zero rows is a legitimate empty state, and a failed read must be
  // surfaced as an error — never masked by stale seed data.
  if (res.status === 'unavailable') {
    return { status: 'ok', data: store.getPublishedGames() };
  }
  return res;
}

/**
 * Fetch published projects for the public Projects listing.
 */
export async function fetchPublishedProjects() {
  const res = await fetchPublishedFromFirestore('projects', normalizeProject);
  // Same policy as fetchPublishedGames: seed fallback only on 'unavailable'.
  if (res.status === 'unavailable') {
    return { status: 'ok', data: store.getPublishedProjects() };
  }
  return res;
}

/**
 * Fetch all games for Admin Management.
 */
export async function fetchAdminGames() {
  if (!isFirebaseConfigured || !db) return store.getGames();
  try {
    const qs = await getDocs(collection(db, 'games'));
    if (!qs.empty) {
      return qs.docs.map((d) => normalizeGame({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[Aarkonam Store] Admin fetch games failed:', err?.message || err);
  }
  return store.getGames();
}

/**
 * Fetch all projects for Admin Management.
 */
export async function fetchAdminProjects() {
  if (!isFirebaseConfigured || !db) return store.getProjects();
  try {
    const qs = await getDocs(collection(db, 'projects'));
    if (!qs.empty) {
      return qs.docs.map((d) => normalizeProject({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[Aarkonam Store] Admin fetch projects failed:', err?.message || err);
  }
  return store.getProjects();
}

/**
 * Fetch all enquiries for Admin Management.
 */
export async function fetchAdminEnquiries() {
  if (!isFirebaseConfigured || !db) return store.getEnquiries();
  try {
    const qs = await getDocs(collection(db, 'enquiries'));
    if (!qs.empty) {
      return qs.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[Aarkonam Store] Admin fetch enquiries failed:', err?.message || err);
  }
  return store.getEnquiries();
}

/**
 * Fetch all administrator roles for Owner Management.
 */
export async function fetchAdminRoles() {
  if (!isFirebaseConfigured || !db) return store.getUsers();
  try {
    const qs = await getDocs(collection(db, 'adminRoles'));
    if (!qs.empty) {
      return qs.docs.map((d) => ({
        id: d.id,
        uid: d.id,
        ...d.data()
      }));
    }
  } catch (err) {
    console.warn('[Aarkonam Store] Admin fetch roles failed:', err?.message || err);
  }
  return store.getUsers();
}

