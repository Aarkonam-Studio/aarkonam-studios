import React from 'react';
import { useRouter } from '../context/RouterContext';

export default function GameCard({ game }) {
  const { navigate } = useRouter();
  const targetRoute = `/games/${game.slug || game.id}`;

  const handleNavigate = () => {
    navigate(targetRoute);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleNavigate();
    }
  };

  return (
    <article
      className="game-card text-focused-card"
      tabIndex={0}
      role="link"
      onClick={handleNavigate}
      onKeyDown={handleKeyDown}
      aria-label={`View details for ${game.title}`}
    >
      <div className="card-hud-header">
        <div className="hud-badge-group">
          <span className="hud-tag active">{game.status || 'Active Realm'}</span>
          {game.genre && (
            <span className="hud-tag gold">{game.genre.split('/')[0].trim()}</span>
          )}
        </div>
        {game.externalUrl && (
          <span className="hud-tag playable-tag" title="Playable demonstration available">
            PLAYABLE INTEL
          </span>
        )}
      </div>

      <div className="game-card-info text-card-body">
        {game.tagline && (
          <p className="game-card-eyebrow hud-font">{game.tagline}</p>
        )}
        <h3 className="game-card-title">{game.title}</h3>
        <p className="game-card-description">
          {game.shortDescription || game.description}
        </p>

        {/* Platforms list */}
        {game.platforms && game.platforms.length > 0 && (
          <div className="game-card-platforms">
            {game.platforms.map((p, idx) => (
              <span key={idx} className="platform-tag">{p}</span>
            ))}
          </div>
        )}

        {/* Technologies highlight */}
        {game.technologies && game.technologies.length > 0 && (
          <div className="card-tech-chips">
            {game.technologies.slice(0, 3).map((tech, idx) => (
              <span key={idx} className="tech-chip mini">{tech}</span>
            ))}
          </div>
        )}

        <div className="game-card-footer">
          <span className="hud-intel-label hud-font">
            {game.statusType === 'prototype' ? 'PROTOTYPE TELEMETRY' : 'MISSION SPECIFICATION'}
          </span>
          <div className="btn-inspect hud-font">
            <span>INSPECT REALM</span>
            <span className="inspect-arrow">›</span>
          </div>
        </div>
      </div>

      {/* Corner decorative HUD notches */}
      <span className="card-notch notch-tl" aria-hidden="true" />
      <span className="card-notch notch-tr" aria-hidden="true" />
      <span className="card-notch notch-bl" aria-hidden="true" />
      <span className="card-notch notch-br" aria-hidden="true" />
    </article>
  );
}
