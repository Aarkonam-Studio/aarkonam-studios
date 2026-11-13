import React, { useState, useEffect } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';
import { store, subscribeToStore, isValidHttpUrl, fetchAdminGames } from '../../services/storeService';
import { useRouter } from '../../context/RouterContext';

export default function AdminGames() {
  const { can } = useAdminAuth();
  const { navigate } = useRouter();

  const [games, setGames] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [editingGame, setEditingGame] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [toast, setToast] = useState('');

  const loadData = () => {
    setGames(store.getGames());
    fetchAdminGames().then((liveGames) => {
      if (liveGames && liveGames.length > 0) {
        setGames(liveGames);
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

  const filteredGames = games.filter((g) => {
    const matchesSearch =
      g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.genre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (g.slug && g.slug.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter =
      filterStatus === 'ALL' ||
      (filterStatus === 'PUBLISHED' && g.published !== false) ||
      (filterStatus === 'DRAFT' && g.published === false);
    return matchesSearch && matchesFilter;
  });

  const handleTogglePublish = (game) => {
    if (!can('publish_content')) return;
    const updated = { ...game, published: !game.published };
    store.saveGame(updated);
    showToast(`"${game.title}" is now ${updated.published ? 'PUBLISHED' : 'DRAFT'}.`);
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!can('edit_content')) return;

    if (!editingGame.title?.trim() || !editingGame.id?.trim()) {
      alert('Title and Unique Identifier are required.');
      return;
    }

    if (editingGame.externalUrl && !isValidHttpUrl(editingGame.externalUrl)) {
      alert('Please enter a valid HTTP or HTTPS external URL (e.g., https://store.steampowered.com).');
      return;
    }

    // Process arrays from comma or newline delimited strings if needed
    const payload = {
      ...editingGame,
      slug: (editingGame.slug || editingGame.id).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
      platforms: Array.isArray(editingGame.platforms)
        ? editingGame.platforms
        : (editingGame.platformsText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      technologies: Array.isArray(editingGame.technologies)
        ? editingGame.technologies
        : (editingGame.technologiesText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      features: Array.isArray(editingGame.features)
        ? editingGame.features
        : (editingGame.featuresText || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      gallery: Array.isArray(editingGame.gallery)
        ? editingGame.gallery
        : (editingGame.galleryText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    };

    store.saveGame(payload);
    showToast(`Game "${payload.title}" saved successfully.`);
    setEditingGame(null);
  };

  const confirmDelete = () => {
    if (!can('delete_content') || !deleteCandidate) return;
    store.deleteGame(deleteCandidate.id);
    showToast(`Game "${deleteCandidate.title}" permanently removed.`);
    setDeleteCandidate(null);
  };

  const openNewForm = () => {
    const newId = `game-${Date.now()}`;
    setEditingGame({
      id: newId,
      slug: newId,
      title: '',
      tagline: '',
      genre: 'Dark Fantasy / Action RPG',
      status: 'In Active Development',
      platformsText: 'PC, Next-Gen Platforms',
      platforms: ['PC', 'Next-Gen Platforms'],
      image: '/images/game-emerald-flagship.jpg',
      leadArtwork: '/images/game-emerald-flagship.jpg',
      shortDescription: '',
      fullDescription: '',
      releaseInfo: '',
      technologiesText: 'Unreal Engine 5.5, Lumen & Nanite, Chaos Oceanic Physics',
      technologies: ['Unreal Engine 5.5', 'Lumen & Nanite', 'Chaos Oceanic Physics'],
      externalUrl: '',
      gameplayInfo: '',
      featuresText: 'Atmospheric celestial physics\nTactical naval vessel combat\nDynamic environmental simulation',
      features: ['Atmospheric celestial physics', 'Tactical naval vessel combat', 'Dynamic environmental simulation'],
      galleryText: '/images/game-emerald-flagship.jpg',
      gallery: ['/images/game-emerald-flagship.jpg'],
      loreSnippet: '',
      published: false,
      featured: false
    });
  };

  const openEditForm = (game) => {
    setEditingGame({
      ...game,
      slug: game.slug || game.id,
      platformsText: (game.platforms || []).join(', '),
      technologiesText: (game.technologies || []).join(', '),
      featuresText: (game.features || []).join('\n'),
      galleryText: (game.gallery || []).join(', ')
    });
  };

  return (
    <AdminLayout currentModule="games" moduleName="GAMES MANAGEMENT">
      <div className="admin-page-header">
        <div className="admin-page-title-group">
          <h1>REALMS & GAMES ARCHIVE</h1>
          <p className="admin-page-subtitle">
            Configure titles, detailed product specs, playable external URLs, media galleries, and publication states.
          </p>
        </div>

        {can('edit_content') && (
          <div className="admin-header-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={openNewForm}
            >
              + NEW REALM TITLE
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
              placeholder="Search by title, genre, or slug..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="admin-search-input"
            />
          </div>

          <div className="filter-button-group">
            {['ALL', 'PUBLISHED', 'DRAFT'].map((f) => (
              <button
                key={f}
                type="button"
                className={`filter-btn ${filterStatus === f ? 'active' : ''}`}
                onClick={() => setFilterStatus(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Games Table */}
        <table className="admin-table">
          <thead>
            <tr>
              <th>TITLE & SLUG</th>
              <th>GENRE</th>
              <th>STATUS</th>
              <th>EXTERNAL PLAYABLE URL</th>
              <th>VISIBILITY</th>
              <th style={{ textAlign: 'right' }}>OPERATIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredGames.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted-text)' }}>
                  No realm records match the specified query.
                </td>
              </tr>
            ) : (
              filteredGames.map((game) => (
                <tr key={game.id}>
                  <td>
                    <strong style={{ color: 'var(--text-primary)', display: 'block' }}>{game.title}</strong>
                    <code style={{ fontSize: '0.6875rem', color: 'var(--antique-gold)' }}>/games/{game.slug || game.id}</code>
                  </td>
                  <td style={{ fontSize: '0.8125rem' }}>{game.genre}</td>
                  <td>
                    <span className="hud-tag active">{game.status}</span>
                  </td>
                  <td>
                    {game.externalUrl ? (
                      <a
                        href={game.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="external-link-preview"
                        title={game.externalUrl}
                      >
                        {game.externalUrl.replace(/^https?:\/\//, '').slice(0, 24)}... ↗
                      </a>
                    ) : (
                      <span style={{ color: 'var(--muted-text)', fontSize: '0.75rem' }}>None configured</span>
                    )}
                  </td>
                  <td>
                    <span className={`status-pill ${game.published !== false ? 'pill-active' : 'pill-inactive'}`}>
                      {game.published !== false ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn-action-view"
                        onClick={() => navigate(`/games/${game.slug || game.id}`)}
                        title="View Public Game Detail Page"
                      >
                        VIEW ↗
                      </button>
                      {can('edit_content') && (
                        <button
                          type="button"
                          className="btn-action-edit"
                          onClick={() => openEditForm(game)}
                        >
                          EDIT
                        </button>
                      )}
                      {can('publish_content') && (
                        <button
                          type="button"
                          className="btn-action-edit"
                          style={{ color: 'var(--antique-gold)', borderColor: 'var(--antique-gold)' }}
                          onClick={() => handleTogglePublish(game)}
                        >
                          {game.published !== false ? 'UNPUBLISH' : 'PUBLISH'}
                        </button>
                      )}
                      {can('delete_content') && (
                        <button
                          type="button"
                          className="btn-action-delete"
                          onClick={() => setDeleteCandidate(game)}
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

      {/* Edit / Create Form Modal */}
      {editingGame && (
        <div className="admin-modal-overlay" onClick={() => setEditingGame(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <h3 className="hud-font" style={{ color: 'var(--text-primary)', fontSize: '1.125rem' }}>
                {editingGame.id ? `EDIT REALM: ${editingGame.title || 'NEW TITLE'}` : 'REGISTER NEW REALM'}
              </h3>
              <button
                type="button"
                className="modal-close-x"
                onClick={() => setEditingGame(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveForm}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label hud-font">GAME TITLE *</label>
                  <input
                    type="text"
                    required
                    value={editingGame.title}
                    onChange={(e) => setEditingGame({ ...editingGame, title: e.target.value })}
                    className="form-input"
                    placeholder="Leviathan: Emerald Odyssey"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">UNIQUE SLUG / ID *</label>
                  <input
                    type="text"
                    required
                    value={editingGame.slug || editingGame.id}
                    onChange={(e) => setEditingGame({ ...editingGame, slug: e.target.value, id: e.target.value })}
                    className="form-input"
                    placeholder="leviathan-emerald-odyssey"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">TAGLINE</label>
                  <input
                    type="text"
                    value={editingGame.tagline || ''}
                    onChange={(e) => setEditingGame({ ...editingGame, tagline: e.target.value })}
                    className="form-input"
                    placeholder="COMMAND THE CELESTIAL SEA"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">GENRE</label>
                  <input
                    type="text"
                    value={editingGame.genre || ''}
                    onChange={(e) => setEditingGame({ ...editingGame, genre: e.target.value })}
                    className="form-input"
                    placeholder="Dark Fantasy / Naval Action RPG"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">DEVELOPMENT STATUS</label>
                  <input
                    type="text"
                    value={editingGame.status || ''}
                    onChange={(e) => setEditingGame({ ...editingGame, status: e.target.value })}
                    className="form-input"
                    placeholder="In Active Development"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">TARGET PLATFORMS (COMMA-SEPARATED)</label>
                  <input
                    type="text"
                    value={editingGame.platformsText || ''}
                    onChange={(e) => setEditingGame({ ...editingGame, platformsText: e.target.value })}
                    className="form-input"
                    placeholder="PC, Next-Gen Platforms"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">RELEASE INFORMATION (OPTIONAL)</label>
                  <input
                    type="text"
                    value={editingGame.releaseInfo || ''}
                    onChange={(e) => setEditingGame({ ...editingGame, releaseInfo: e.target.value })}
                    className="form-input"
                    placeholder="Target Release: 2027 · Alpha Registration Open"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label hud-font">EXTERNAL GAME URL / PLAYABLE LINK</label>
                  <input
                    type="url"
                    value={editingGame.externalUrl || ''}
                    onChange={(e) => setEditingGame({ ...editingGame, externalUrl: e.target.value })}
                    className="form-input"
                    placeholder="https://store.steampowered.com/app/..."
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">TECHNOLOGIES USED (COMMA-SEPARATED)</label>
                <input
                  type="text"
                  value={editingGame.technologiesText || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, technologiesText: e.target.value })}
                  className="form-input"
                  placeholder="Unreal Engine 5.5, Lumen & Nanite, Chaos Oceanic Physics, DirectX 12"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">SHORT DESCRIPTION (FOR CARDS & SUMMARY)</label>
                <textarea
                  rows="2"
                  value={editingGame.shortDescription || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, shortDescription: e.target.value })}
                  className="form-textarea"
                  placeholder="Concise card summary..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">FULL DESCRIPTION (FOR DEDICATED GAME DETAIL PAGE)</label>
                <textarea
                  rows="4"
                  value={editingGame.fullDescription || editingGame.description || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, fullDescription: e.target.value })}
                  className="form-textarea"
                  placeholder="In-depth narrative background and high-concept overview..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">GAMEPLAY SYSTEMS & MECHANICS</label>
                <textarea
                  rows="3"
                  value={editingGame.gameplayInfo || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, gameplayInfo: e.target.value })}
                  className="form-textarea"
                  placeholder="Mechanics, naval combat loops, tactical systems..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">KEY FEATURES (ONE PER LINE)</label>
                <textarea
                  rows="3"
                  value={editingGame.featuresText || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, featuresText: e.target.value })}
                  className="form-textarea"
                  placeholder="Atmospheric ocean physics\nTactical naval weaponry\nAncient relic lore mechanics"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">GALLERY & MEDIA PATHS (COMMA-SEPARATED)</label>
                <input
                  type="text"
                  value={editingGame.galleryText || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, galleryText: e.target.value })}
                  className="form-input"
                  placeholder="/images/game-emerald-flagship.jpg, /images/home-background.png"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label hud-font">LORE EXCERPT / ATMOSPHERIC QUOTE</label>
                <textarea
                  rows="2"
                  value={editingGame.loreSnippet || ''}
                  onChange={(e) => setEditingGame({ ...editingGame, loreSnippet: e.target.value })}
                  className="form-textarea"
                  placeholder="Forged in the obsidian shipyards of the High Sovereignty..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem', display: 'flex', gap: '2rem' }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={editingGame.published !== false}
                    onChange={(e) => setEditingGame({ ...editingGame, published: e.target.checked })}
                    className="form-checkbox"
                  />
                  <span className="checkbox-custom" />
                  <span className="checkbox-text">Publish publicly in catalog</span>
                </label>

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(editingGame.featured)}
                    onChange={(e) => setEditingGame({ ...editingGame, featured: e.target.checked })}
                    className="form-checkbox"
                  />
                  <span className="checkbox-custom" />
                  <span className="checkbox-text">Feature as spotlight title</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingGame(null)}
                >
                  CANCEL
                </button>
                <button type="submit" className="btn-primary">
                  SAVE REALM CHANGES
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteCandidate && (
        <div className="admin-modal-overlay" onClick={() => setDeleteCandidate(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h3 className="hud-font" style={{ color: '#ef4444', marginBottom: '1rem' }}>
              CONFIRM REALM PURGE
            </h3>
            <p style={{ color: 'var(--silver)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
              Are you sure you want to permanently delete <strong>"{deleteCandidate.title}"</strong>? This will remove the title from the public catalog and database.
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
                PERMANENTLY PURGE
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
