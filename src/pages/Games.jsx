import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import SectionHeader from '../components/SectionHeader';
import GameCard from '../components/GameCard';
import { fetchPublishedGames, subscribeToStore } from '../services/storeService';
import { Link, useRouter } from '../context/RouterContext';

export default function Games() {
  const { navigate } = useRouter();
  const [state, setState] = useState({ status: 'loading', data: [] });

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetchPublishedGames().then((res) => {
        if (!cancelled) setState(res);
      });
    };
    load();
    const unsub = subscribeToStore(load);
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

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
        <div className="ambient-grain" aria-hidden="true" />
        <div className="ambient-vignette" aria-hidden="true" />
        <main id="main-content" className="main-content" tabIndex="-1">
          <div className="content-wrapper" style={{ textAlign: 'center', padding: '6rem 1.5rem' }}>
            <span className="hud-tag gold">TELEMETRY ERROR // UNAVAILABLE</span>
            <p style={{ color: 'var(--silver)', marginTop: '1rem' }}>
              Unable to load the realm archive. Please retry shortly.
            </p>
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              ↻ RETRY SYNC
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const games = state.data || [];

  // Featured flagship game
  const featuredGame = games.find((g) => g.featured) || games[0];

  return (
    <div className="page-container">
      <Navigation />
      <div className="ambient-grain" aria-hidden="true" />
      <div className="ambient-vignette" aria-hidden="true" />

      <main id="main-content" className="main-content" tabIndex="-1">
        <div className="content-wrapper">
          <SectionHeader
            eyebrow="PORTFOLIO // ACTIVE REALMS"
            title="GAMES &"
            titleHighlight="EXPERIENCES"
            subtitle="Original intellectual properties forged in dark fantasy, atmospheric science-fiction, and tactical world simulation."
          />

          {/* Featured Game Spotlight */}
          {featuredGame && (
            <section className="featured-game-spotlight" aria-labelledby="featured-game-title">
              <div className="featured-game-banner">
                <div className="featured-game-gradient" />
                <div className="featured-game-inner">
                  <div className="featured-badge-row">
                    <span className="hud-tag gold">FLAGSHIP TITLE</span>
                    <span className="hud-tag active">{featuredGame.status}</span>
                  </div>

                  <p className="featured-game-tagline hud-font">{featuredGame.tagline}</p>
                  <h2 id="featured-game-title" className="featured-game-title">
                    {featuredGame.title}
                  </h2>
                  <p className="featured-game-desc">
                    {featuredGame.shortDescription || featuredGame.description}
                  </p>

                  <div className="featured-game-meta">
                    <div className="meta-block">
                      <span className="meta-label hud-font">GENRE</span>
                      <span className="meta-value">{featuredGame.genre}</span>
                    </div>
                    <div className="meta-block">
                      <span className="meta-label hud-font">PLATFORMS</span>
                      <span className="meta-value">{featuredGame.platforms?.join(' · ') || 'PC'}</span>
                    </div>
                    {featuredGame.releaseInfo && (
                      <div className="meta-block">
                        <span className="meta-label hud-font">RELEASE</span>
                        <span className="meta-value gold-accent">{featuredGame.releaseInfo}</span>
                      </div>
                    )}
                  </div>

                  <div className="featured-game-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => navigate(`/games/${featuredGame.slug || featuredGame.id}`)}
                    >
                      EXPAND MISSION INTEL <span>›</span>
                    </button>
                    {featuredGame.externalUrl && (
                      <a
                        href={featuredGame.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary"
                      >
                        PLAYABLE DEMO ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* All Games Grid */}
          <section className="games-archive-section">
            <div className="archive-header-row">
              <h3 className="archive-title hud-font">DEVELOPMENT ARCHIVE</h3>
              <span className="archive-count hud-font">
                0{games.length} PROPERTIES REGISTERED
              </span>
            </div>

            <div className="game-grid text-focused-grid">
              {games.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                />
              ))}
            </div>

            {games.length === 0 && (
              <div className="empty-filter-state">
                <p className="hud-font">NO PUBLISHED REALMS CURRENTLY REGISTERED.</p>
              </div>
            )}
          </section>

          {/* Disclaimer & Integrity Note */}
          <div className="integrity-note-box">
            <span className="note-icon">ℹ</span>
            <p>
              <strong>PRODUCTION DISCLOSURE:</strong> All projects listed reflect active concepts, architectural prototypes, and titles in development by Aarkonam Studios. We do not publish speculative release dates or premature commercial commitments.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
