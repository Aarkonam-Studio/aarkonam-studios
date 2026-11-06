import React from 'react';
import { useRouter } from '../context/RouterContext';
import { isValidHttpUrl } from '../services/storeService';

export default function ProjectCard({ project }) {
  const { navigate } = useRouter();

  const isWebDev =
    project.category === 'Web Development' &&
    isValidHttpUrl(project.externalUrl);

  const internalRoute = `/projects/${project.slug || project.id}`;

  const handleClick = (e) => {
    if (isWebDev) {
      // Direct external link requirement for Web Development portfolio items
      window.open(project.externalUrl, '_blank', 'noopener,noreferrer');
    } else {
      navigate(internalRoute);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <article
      className={`project-card text-focused-project-card ${isWebDev ? 'web-portfolio-card' : ''}`}
      tabIndex={0}
      role="link"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={
        isWebDev
          ? `Visit external website for ${project.title} (opens in new tab)`
          : `View system details for ${project.title}`
      }
    >
      <div className="card-hud-header">
        <div className="hud-badge-group">
          <span className="hud-tag gold">{project.category}</span>
          <span className="hud-tag active">{project.status || 'Active'}</span>
        </div>
        {isWebDev ? (
          <span className="hud-tag external-badge" title="Opens external website in new tab">
            EXTERNAL PORTAL ↗
          </span>
        ) : (
          project.metric && (
            <span className="hud-tag metric-badge">{project.metric.split('@')[0].trim()}</span>
          )
        )}
      </div>

      <div className="project-card-body">
        {project.scope && (
          <div className="project-scope-label hud-font">{project.scope}</div>
        )}

        <h3 className="project-card-title">
          {project.title}
          {isWebDev && <span className="external-icon-pill" aria-hidden="true">↗</span>}
        </h3>

        <p className="project-card-desc">
          {project.shortDescription || project.description}
        </p>

        {/* Technologies Stack */}
        {((project.technologies && project.technologies.length > 0) ||
          (project.techStack && project.techStack.length > 0)) && (
          <div className="project-tech-stack">
            {(project.technologies || project.techStack).map((tech, idx) => (
              <span key={idx} className="tech-chip">{tech}</span>
            ))}
          </div>
        )}

        {/* Key Features Preview (for non-web-dev or detail items) */}
        {!isWebDev && project.features && project.features.length > 0 && (
          <div className="project-features-list">
            {project.features.slice(0, 2).map((feat, idx) => (
              <div key={idx} className="project-feature-item">
                <span className="feat-dot">▪</span>
                <span>{feat}</span>
              </div>
            ))}
          </div>
        )}

        <div className="project-card-footer">
          {isWebDev ? (
            <div className="btn-external-link hud-font">
              <span>VISIT LIVE WEBSITE</span>
              <span className="external-arrow">↗</span>
            </div>
          ) : (
            <div className="btn-inspect hud-font">
              <span>INSPECT ARCHITECTURE</span>
              <span className="inspect-arrow">›</span>
            </div>
          )}
        </div>
      </div>

      {/* Decorative cybernetic lines */}
      <div className="project-accent-rule" />
      <span className="card-notch notch-tl" aria-hidden="true" />
      <span className="card-notch notch-tr" aria-hidden="true" />
      <span className="card-notch notch-bl" aria-hidden="true" />
      <span className="card-notch notch-br" aria-hidden="true" />
    </article>
  );
}
