import React, { useState, useEffect } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';
import { store, subscribeToStore, isValidHttpUrl, fetchAdminProjects } from '../../services/storeService';
import { useRouter } from '../../context/RouterContext';

export default function AdminProjects() {
  const { can } = useAdminAuth();
  const { navigate } = useRouter();

  const [projects, setProjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [editingProject, setEditingProject] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [toast, setToast] = useState('');

  const loadData = () => {
    setProjects(store.getProjects());
    fetchAdminProjects().then((liveProjects) => {
      if (liveProjects && liveProjects.length > 0) {
        setProjects(liveProjects);
      }
    });
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToStore(loadData);
    return () => unsub();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.slug && p.slug.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = filterCategory === 'ALL' || p.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const handleTogglePublish = (project) => {
    if (!can('publish_content')) return;
    const updated = { ...project, published: !project.published };
    store.saveProject(updated);
    showToast(`"${project.title}" is now ${updated.published ? 'PUBLISHED' : 'DRAFT'}.`);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!can('edit_content')) return;

    if (!editingProject.title?.trim() || !editingProject.id?.trim()) {
      alert('Project Title and Identifier are required.');
      return;
    }

    if (editingProject.externalUrl && !isValidHttpUrl(editingProject.externalUrl)) {
      alert('Please enter a valid HTTP or HTTPS URL (e.g. https://aarkonamstudios.com).');
      return;
    }

    const payload = {
      ...editingProject,
      slug: (editingProject.slug || editingProject.id).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
      technologies: Array.isArray(editingProject.technologies)
        ? editingProject.technologies
        : (editingProject.technologiesText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      features: Array.isArray(editingProject.features)
        ? editingProject.features
        : (editingProject.featuresText || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      gallery: Array.isArray(editingProject.gallery)
        ? editingProject.gallery
        : (editingProject.galleryText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    };

    store.saveProject(payload);
    showToast(`Project "${payload.title}" saved successfully.`);
    setEditingProject(null);
  };

  const confirmDelete = () => {
    if (!can('delete_content') || !deleteCandidate) return;
    store.deleteProject(deleteCandidate.id);
    showToast(`Project "${deleteCandidate.title}" permanently removed.`);
    setDeleteCandidate(null);
  };

  const openNewForm = () => {
    const newId = `proj-${Date.now()}`;
    setEditingProject({
      id: newId,
      slug: newId,
      title: '',
      shortDescription: '',
      fullDescription: '',
      category: 'Web Development',
      status: 'In Active Development',
      scope: 'Applied Research',
      metric: 'Sub-4ms Execution',
      problemSolved: '',
      detailedContent: '',
      technologiesText: 'React 19, Vite, TypeScript, WebGL',
      technologies: ['React 19', 'Vite', 'TypeScript', 'WebGL'],
      externalUrl: '',
      featuresText: 'High-throughput procedural generation\nHardware-accelerated compute shaders',
      features: ['High-throughput procedural generation', 'Hardware-accelerated compute shaders'],
      galleryText: '/images/home-background.png',
      gallery: ['/images/home-background.png'],
      image: '/images/home-background.png',
      published: false,
      featured: false
    });
  };

  const openEditForm = (project) => {
    setEditingProject({
      ...project,
      slug: project.slug || project.id,
      technologiesText: (project.technologies || project.techStack || []).join(', '),
      featuresText: (project.features || []).join('\n'),
      galleryText: (project.gallery || []).join(', ')
    });
  };

  return (
    <AdminLayout currentModule="projects" moduleName="PROJECTS MANAGEMENT">
      <div className="admin-page-header">
        <div className="admin-page-title-group">
          <h1>APPLIED SYSTEMS & WEB PORTFOLIO</h1>
          <p className="admin-page-subtitle">
            Configure internal architectures, autonomous agent heuristics, Web Development portfolio links, and technical specifications.
          </p>
        </div>

        {can('edit_content') && (
          <div className="admin-header-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={openNewForm}
            >
              + NEW SYSTEM
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="submission-banner banner-success" style={{ marginBottom: '1.5rem', padding: '0.875rem 1.25rem' }}>
          <span>✔ {toast}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="admin-table-container">
        <div className="table-toolbar">
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Search by title, category, or slug..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="admin-search-input"
            />
          </div>

          <div className="filter-button-group">
            {['ALL', 'Web Development', 'AI / AUTOMATION', 'SYSTEMS & SOFTWARE'].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-btn ${filterCategory === cat ? 'active' : ''}`}
                onClick={() => setFilterCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Projects Table */}
        <table className="admin-table">
          <thead>
            <tr>
              <th>SYSTEM TITLE & SLUG</th>
              <th>CATEGORY</th>
              <th>STATUS</th>
              <th>EXTERNAL PORTAL / WEBSITE</th>
              <th>VISIBILITY</th>
              <th style={{ textAlign: 'right' }}>OPERATIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredProjects.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted-text)' }}>
                  No system records match the specified query.
                </td>
              </tr>
            ) : (
              filteredProjects.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong style={{ color: 'var(--text-primary)', display: 'block' }}>{p.title}</strong>
                    <code style={{ fontSize: '0.6875rem', color: 'var(--antique-gold)' }}>/projects/{p.slug || p.id}</code>
                  </td>
                  <td>
                    <span className="hud-tag gold">{p.category}</span>
                  </td>
                  <td>
                    <span className="hud-tag active">{p.status}</span>
                  </td>
                  <td>
                    {p.externalUrl ? (
                      <a
                        href={p.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="external-link-preview"
                        title={p.externalUrl}
                      >
                        {p.externalUrl.replace(/^https?:\/\//, '').slice(0, 24)}... ↗
                      </a>
                    ) : (
                      <span style={{ color: 'var(--muted-text)', fontSize: '0.75rem' }}>None configured</span>
                    )}
                  </td>
                  <td>
                    <span className={`status-pill ${p.published !== false ? 'pill-active' : 'pill-inactive'}`}>
                      {p.published !== false ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn-action-view"
                        onClick={() => {
                          if (p.category === 'Web Development' && isValidHttpUrl(p.externalUrl)) {
                            window.open(p.externalUrl, '_blank', 'noopener,noreferrer');
                          } else {
                            navigate(`/projects/${p.slug || p.id}`);
                          }
                        }}
                        title={p.category === 'Web Development' ? 'Open Live External Website' : 'View System Detail Page'}
                      >
                        {p.category === 'Web Development' ? 'SITE ↗' : 'VIEW ↗'}
                      </button>
                      {can('edit_content') && (
                        <button
                          type="button"
                          className="btn-action-edit"
                          onClick={() => openEditForm(p)}
                        >
                          EDIT
                        </button>
                      )}
                      {can('publish_content') && (
                        <button
                          type="button"
                          className="btn-action-edit"
                          style={{ color: 'var(--antique-gold)', borderColor: 'var(--antique-gold)' }}
                          onClick={() => handleTogglePublish(p)}
                        >
                          {p.published !== false ? 'UNPUBLISH' : 'PUBLISH'}
                        </button>
                      )}
                      {can('delete_content') && (
                        <button
                          type="button"
                          className="btn-action-delete"
                          onClick={() => setDeleteCandidate(p)}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Form Modal */}
      {editingProject && (
        <div className="admin-modal-overlay" onClick={() => setEditingProject(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <h3 className="hud-font" style={{ color: 'var(--text-primary)', fontSize: '1.125rem' }}>
                {editingProject.id ? `EDIT SYSTEM: ${editingProject.title || 'NEW SYSTEM'}` : 'REGISTER NEW SYSTEM'}
              </h3>
              <button
                type="button"
                className="modal-close-x"
                onClick={() => setEditingProject(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label hud-font">PROJECT TITLE *</label>
                  <input
                    type="text"
                    required
                    value={editingProject.title}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                    className="form-input"
                    placeholder="Aarkonam Noir Creative Portal"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">IDENTIFIER (SLUG) *</label>
                  <input
                    type="text"
                    required
                    value={editingProject.slug || editingProject.id}
                    onChange={(e) => setEditingProject({ ...editingProject, slug: e.target.value, id: e.target.value })}
                    className="form-input"
                    placeholder="aarkonam-noir-portal"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">CATEGORY</label>
                  <select
                    value={editingProject.category}
                    onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                    className="form-select"
                  >
                    <option value="Web Development">Web Development (Opens External Website)</option>
                    <option value="AI / AUTOMATION">AI / AUTOMATION</option>
                    <option value="SYSTEMS & SOFTWARE">SYSTEMS & SOFTWARE</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">DEVELOPMENT STATUS</label>
                  <input
                    type="text"
                    value={editingProject.status || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value })}
                    className="form-input"
                    placeholder="Production Ready"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">EXTERNAL WEBSITE / REPOSITORY URL</label>
                  <input
                    type="url"
                    value={editingProject.externalUrl || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, externalUrl: e.target.value })}
                    className="form-input"
                    placeholder="https://aarkonamstudios.com"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">BENCHMARK / METRIC</label>
                  <input
                    type="text"
                    value={editingProject.metric || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, metric: e.target.value })}
                    className="form-input"
                    placeholder="100/100 Lighthouse Performance"
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">TECHNOLOGIES USED (COMMA-SEPARATED)</label>
                <input
                  type="text"
                  value={editingProject.technologiesText || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, technologiesText: e.target.value })}
                  className="form-input"
                  placeholder="React 19, Vite, Firebase, Web Cryptography, CSS3 Shaders"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">SHORT DESCRIPTION (FOR CARDS & SUMMARY)</label>
                <textarea
                  rows="2"
                  value={editingProject.shortDescription || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, shortDescription: e.target.value })}
                  className="form-textarea"
                  placeholder="Concise summary for public card display..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">FULL DESCRIPTION (FOR DEDICATED DETAIL PAGE)</label>
                <textarea
                  rows="4"
                  value={editingProject.fullDescription || editingProject.description || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, fullDescription: e.target.value })}
                  className="form-textarea"
                  placeholder="Comprehensive technical architecture and background overview..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">PROBLEM BEING SOLVED</label>
                <textarea
                  rows="3"
                  value={editingProject.problemSolved || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, problemSolved: e.target.value })}
                  className="form-textarea"
                  placeholder="Specific engineering bottlenecks or industry problems addressed..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">KEY FEATURES & CAPABILITIES (ONE PER LINE)</label>
                <textarea
                  rows="3"
                  value={editingProject.featuresText || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, featuresText: e.target.value })}
                  className="form-textarea"
                  placeholder="Zero-dependency custom client routing\n256-bit salted cryptographic operator enclave\nStrict Content-Security-Policy enforcement"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">GALLERY & DEMO MEDIA PATHS (COMMA-SEPARATED)</label>
                <input
                  type="text"
                  value={editingProject.galleryText || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, galleryText: e.target.value })}
                  className="form-input"
                  placeholder="/images/home-background.png, /images/studio-grand-archive.png"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem', display: 'flex', gap: '2rem' }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={editingProject.published !== false}
                    onChange={(e) => setEditingProject({ ...editingProject, published: e.target.checked })}
                    className="form-checkbox"
                  />
                  <span className="checkbox-custom" />
                  <span className="checkbox-text">Publish publicly in Projects catalog</span>
                </label>

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProject.featured)}
                    onChange={(e) => setEditingProject({ ...editingProject, featured: e.target.checked })}
                    className="form-checkbox"
                  />
                  <span className="checkbox-custom" />
                  <span className="checkbox-text">Feature as spotlight system</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingProject(null)}
                >
                  CANCEL
                </button>
                <button type="submit" className="btn-primary">
                  SAVE SYSTEM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteCandidate && (
        <div className="admin-modal-overlay" onClick={() => setDeleteCandidate(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h3 className="hud-font" style={{ color: '#ef4444', marginBottom: '1rem' }}>
              CONFIRM SYSTEM PURGE
            </h3>
            <p style={{ color: 'var(--silver)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
              Permanently delete <strong>"{deleteCandidate.title}"</strong>? This will remove the framework from the public catalog.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDeleteCandidate(null)}
              >
                ABORT
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#ef4444', borderColor: '#ef4444' }}
                onClick={confirmDelete}
              >
                DELETE SYSTEM
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
