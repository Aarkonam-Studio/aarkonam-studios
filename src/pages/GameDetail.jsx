import React, { useEffect, useState } from 'react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { useRouter } from '../context/RouterContext';
import { fetchGame, subscribeToStore } from '../services/storeService';

export default function GameDetail({ identifier }) {
  const { navigate } = useRouter();
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetchGame({ id: identifier, slug: identifier }).then((res) => {
        if (!cancelled) setState(res);
      });
    };
    load();
    const unsub = subscribeToStore(load);
    return () => {
      cancelled = true;
      unsub();
    };
  }, [identifier]);

  if (state.status === 'loading') {
    return (
      <div className="page-container">
        <Navigation />
        <main id="main-content" className="main-content" tabIndex="-1">
          <div className="content-wrapper" style={{ padding: '6rem 1.5rem', textAlign: 'center' }}>
            <span className="hud-tag gold">TELEMETRY SYNC // LOADING</span>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="page-container">
        <Navigation />
        <main id="main-content" className="main-content" tabIndex="-1">
          <div className="content-wrapper" style={{ textAlign: 'center', padding: '6rem 1.5rem' }}>
            <span className="hud-tag gold">TELEMETRY ERROR // UNAVAILABLE</span>
            <p style={{ color: 'var(--silver)', marginTop: '1rem' }}>
              Unable to load this realm archive. Please retry shortly.
            </p>
            <button type="button" className="btn-primary" onClick={() => navigate('/games')}>
              ← RETURN TO GAMES ARCHIVE
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (state.status !== 'ok' || !state.data) {
    return (
      <div className="page-container">
        <Navigation />
        <div className="ambient-grain" aria-hidden="true" />
        <div className="ambient-vignette" aria-hidden="true" />

        <main id="main-content" className="main-content not-found-main" tabIndex="-1">
          <div className="content-wrapper" style={{ textAlign: 'center', padding: '6rem 1.5rem' }}>
            <span className="hud-tag gold" style={{ marginBottom: '1rem', display: 'inline-block' }}>
              TELEMETRY ERROR // 404
            </span>
            <h1 className="hud-font" style={{ fontSize: '2rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
              REALM INTEL NOT FOUND
            </h1>
            <p style={{ color: 'var(--silver)', maxWidth: '540px', margin: '0 auto 2rem auto', lineHeight: '1.6' }}>
              The requested realm identifier (<code>{identifier}</code>) does not correspond to any registered production archive in the sovereign index.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/games')}
            >
              ← RETURN TO GAMES ARCHIVE
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return <GameDetailContent game={state.data} />;
}

function GameDetailContent({ game }) {
  const { navigate } = useRouter();

  useEffect(() => {
    if (game) {
      document.title = `${game.title} | Aarkonam Studios`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [game]);

  const galleryImages = Array.isArray(game.gallery) && game.gallery.length > 0
    ? game.gallery
    : (game.image ? [game.image] : []);

  return (
    <div className="page-container game-detail-page">
      <Navigation />
      <div className="ambient-grain" aria-hidden="true" />
      <div className="ambient-vignette" aria-hidden="true" />

      <main id="main-content" className="main-content" tabIndex="-1">
        <div className="content-wrapper">
          {/* Breadcrumb & Return Navigation */}
          <div className="detail-breadcrumb-bar">
            <button
              type="button"
              className="btn-back-link hud-font"
              onClick={() => navigate('/games')}
              aria-label="Return to Games catalog"
            >
              ← RETURN TO GAMES ARCHIVE
            </button>
            <div className="breadcrumb-trail">
              <span>REALMS</span>
              <span className="trail-sep">/</span>
              <span className="trail-current hud-font">{game.title}</span>
            </div>
          </div>

          {/* Product Showcase Hero */}
          <section className="product-hero-panel" aria-labelledby="game-detail-title">
            <div className="product-hero-inner">
              <div className="product-badge-row">
                <span className="hud-tag active">{game.status || 'Active Realm'}</span>
                {game.genre && <span className="hud-tag gold">{game.genre}</span>}
                {game.platforms && (
                  <span className="hud-tag platform-meta">{game.platforms.join(' · ')}</span>
                )}
              </div>

              {game.tagline && (
                <p className="product-hero-eyebrow hud-font">{game.tagline}</p>
              )}

              <h1 id="game-detail-title" className="product-hero-title">
                {game.title}
              </h1>

              <p className="product-hero-lead">
                {game.fullDescription || game.description}
              </p>

              {/* Action directives */}
              <div className="product-hero-actions">
                {game.externalUrl && (
                  <a
                    href={game.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    ACCESS PLAYABLE LINK ↗
                  </a>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate('/contact')}
                >
                  INQUIRE ON PRODUCTION
                </button>
              </div>

              {/* Technical & Release Telemetry Bar */}
              <div className="product-spec-strip">
                <div className="spec-col">
                  <span className="spec-col-label hud-font">GENRE</span>
                  <span className="spec-col-val">{game.genre || 'Interactive Realm'}</span>
                </div>
                <div className="spec-col">
                  <span className="spec-col-label hud-font">TARGET PLATFORMS</span>
                  <span className="spec-col-val">{game.platforms?.join(', ') || 'PC'}</span>
                </div>
                <div className="spec-col">
                  <span className="spec-col-label hud-font">DEVELOPMENT STATUS</span>
                  <span className="spec-col-val emerald-accent">{game.status || 'Active'}</span>
                </div>
                {game.releaseInfo && (
                  <div className="spec-col">
                    <span className="spec-col-label hud-font">RELEASE TELEMETRY</span>
                    <span className="spec-col-val gold-accent">{game.releaseInfo}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Gameplay & Mechanics Briefing */}
          {game.gameplayInfo && (
            <section className="detail-narrative-section">
              <div className="section-hud-label hud-font">01 // CORE GAMEPLAY ARCHITECTURE</div>
              <h2 className="detail-section-title">GAMEPLAY DYNAMICS & SYSTEMS</h2>
              <p className="detail-paragraph">{game.gameplayInfo}</p>
            </section>
          )}

          {/* Core Features Grid */}
          {game.features && game.features.length > 0 && (
            <section className="detail-features-section">
              <div className="section-hud-label hud-font">02 // CAPABILITY SPECIFICATIONS</div>
              <h2 className="detail-section-title">KEY DESIGN PILLARS</h2>
              <div className="features-showcase-grid">
                {game.features.map((feat, idx) => (
                  <div key={idx} className="feature-showcase-card">
                    <div className="feature-card-num hud-font">0{idx + 1}</div>
                    <p className="feature-card-text">{feat}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Technical Architecture */}
          {((game.technologies && game.technologies.length > 0) || game.technicalHighlights) && (
            <section className="detail-tech-section">
              <div className="section-hud-label hud-font">03 // ENGINEERING & ENGINE PIPELINE</div>
              <h2 className="detail-section-title">TECHNOLOGY BENCHMARK</h2>
              {game.technicalHighlights && (
                <p className="detail-paragraph" style={{ marginBottom: '1.5rem' }}>
                  {game.technicalHighlights}
                </p>
              )}
              {game.technologies && game.technologies.length > 0 && (
                <div className="tech-chips-large">
                  {game.technologies.map((t, idx) => (
                    <span key={idx} className="tech-badge-large hud-font">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Lore Excerpt & Atmospheric Snippet */}
          {game.loreSnippet && (
            <section className="detail-lore-panel">
              <div className="lore-accent-mark">“</div>
              <blockquote className="lore-quote">{game.loreSnippet}</blockquote>
              <cite className="lore-cite hud-font">
                // ARCHIVE TRANSCRIPTION: {game.title.toUpperCase()}
              </cite>
            </section>
          )}

          {/* Visual Gallery / Demonstrations */}
          {galleryImages.length > 0 && (
            <section className="detail-gallery-section">
              <div className="section-hud-label hud-font">04 // VISUAL ASSET ARCHIVE</div>
              <h2 className="detail-section-title">SURFACE INTEL & ARTWORK</h2>
              <div className="detail-gallery-grid">
                {galleryImages.map((imgSrc, idx) => (
                  <div key={idx} className="gallery-frame">
                    <img
                      src={imgSrc}
                      alt={`${game.title} visual archive ${idx + 1}`}
                      className="gallery-frame-img"
                      loading="lazy"
                    />
                    <div className="gallery-frame-overlay">
                      <span className="hud-font frame-label">
                        FIG 0{idx + 1} // {game.title.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Footer Navigation CTA */}
          <div className="detail-footer-cta">
            <button
              type="button"
              className="btn-back-large hud-font"
              onClick={() => navigate('/games')}
            >
              ← RETURN TO ALL REALMS
            </button>
            {game.externalUrl && (
              <a
                href={game.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                OPEN EXTERNAL PORTAL ↗
              </a>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
