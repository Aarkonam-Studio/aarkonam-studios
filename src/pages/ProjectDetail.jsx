import React, { useEffect, useState } from 'react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { useRouter } from '../context/RouterContext';
import { fetchProject, isValidHttpUrl, subscribeToStore } from '../services/storeService';

export default function ProjectDetail({ identifier }) {
  const { navigate } = useRouter();
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetchProject({ id: identifier, slug: identifier }).then((res) => {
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
            <span className="hud-tag gold">SYSTEM SYNC // LOADING</span>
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
            <span className="hud-tag gold">SYSTEM ERROR // UNAVAILABLE</span>
            <p style={{ color: 'var(--silver)', marginTop: '1rem' }}>
              Unable to load this system specification. Please retry shortly.
            </p>
            <button type="button" className="btn-primary" onClick={() => navigate('/projects')}>
              ← RETURN TO SYSTEMS CATALOG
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
              SYSTEM ERROR // 404
            </span>
            <h1 className="hud-font" style={{ fontSize: '2rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
              SYSTEM SPECIFICATION NOT FOUND
            </h1>
            <p style={{ color: 'var(--silver)', maxWidth: '540px', margin: '0 auto 2rem auto', lineHeight: '1.6' }}>
              The requested architecture identifier (<code>{identifier}</code>) does not correspond to any active system specification in our engineering archives.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/projects')}
            >
              ← RETURN TO SYSTEMS CATALOG
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return <ProjectDetailContent project={state.data} />;
}

function ProjectDetailContent({ project }) {
  const { navigate } = useRouter();

  useEffect(() => {
    if (project) {
      document.title = `${project.title} | Aarkonam Systems`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [project]);

  const technologies =
    (Array.isArray(project.technologies) && project.technologies.length > 0)
      ? project.technologies
      : (Array.isArray(project.techStack) ? project.techStack : []);

  const galleryImages = Array.isArray(project.gallery) && project.gallery.length > 0
    ? project.gallery
    : (project.image ? [project.image] : []);

  const hasValidExternal = isValidHttpUrl(project.externalUrl);

  return (
    <div className="page-container project-detail-page">
      <Navigation />
      <div className="ambient-grain" aria-hidden="true" />
      <div className="ambient-vignette" aria-hidden="true" />

      <main id="main-content" className="main-content" tabIndex="-1">
        <div className="content-wrapper">
          {/* Breadcrumb Navigation */}
          <div className="detail-breadcrumb-bar">
            <button
              type="button"
              className="btn-back-link hud-font"
              onClick={() => navigate('/projects')}
              aria-label="Return to Projects catalog"
            >
              ← RETURN TO SYSTEMS CATALOG
            </button>
            <div className="breadcrumb-trail">
              <span>PROJECTS</span>
              <span className="trail-sep">/</span>
              <span className="trail-current hud-font">{project.title}</span>
            </div>
          </div>

          {/* Project Header Showcase */}
          <section className="product-hero-panel" aria-labelledby="project-detail-title">
            <div className="product-hero-inner">
              <div className="product-badge-row">
                <span className="hud-tag gold">{project.category}</span>
                <span className="hud-tag active">{project.status || 'Active Framework'}</span>
                {project.scope && <span className="hud-tag platform-meta">{project.scope}</span>}
              </div>

              <h1 id="project-detail-title" className="product-hero-title">
                {project.title}
              </h1>

              <p className="product-hero-lead">
                {project.fullDescription || project.description}
              </p>

              {/* Action directives */}
              <div className="product-hero-actions">
                {hasValidExternal && (
                  <a
                    href={project.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    ACCESS LIVE PLATFORM / REPOSITORY ↗
                  </a>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate('/contact')}
                >
                  DISCUSS TECHNICAL LICENSING
                </button>
              </div>

              {/* Technical Telemetry Strip */}
              <div className="product-spec-strip">
                <div className="spec-col">
                  <span className="spec-col-label hud-font">CATEGORY</span>
                  <span className="spec-col-val">{project.category}</span>
                </div>
                <div className="spec-col">
                  <span className="spec-col-label hud-font">DEVELOPMENT STATUS</span>
                  <span className="spec-col-val emerald-accent">{project.status || 'Active'}</span>
                </div>
                {project.metric && (
                  <div className="spec-col">
                    <span className="spec-col-label hud-font">BENCHMARK PERFORMANCE</span>
                    <span className="spec-col-val gold-accent">{project.metric}</span>
                  </div>
                )}
                {project.scope && (
                  <div className="spec-col">
                    <span className="spec-col-label hud-font">RESEARCH SCOPE</span>
                    <span className="spec-col-val">{project.scope}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Problem Being Solved */}
          {project.problemSolved && (
            <section className="detail-narrative-section">
              <div className="section-hud-label hud-font">01 // ENGINEERING CHALLENGE & CONTEXT</div>
              <h2 className="detail-section-title">THE PROBLEM BEING SOLVED</h2>
              <p className="detail-paragraph">{project.problemSolved}</p>
            </section>
          )}

          {/* Core Features & Architectural Capabilities */}
          {project.features && project.features.length > 0 && (
            <section className="detail-features-section">
              <div className="section-hud-label hud-font">02 // ARCHITECTURAL CAPABILITIES</div>
              <h2 className="detail-section-title">SYSTEM SPECIFICATIONS</h2>
              <div className="features-showcase-grid">
                {project.features.map((feat, idx) => (
                  <div key={idx} className="feature-showcase-card">
                    <div className="feature-card-num hud-font">0{idx + 1}</div>
                    <p className="feature-card-text">{feat}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Technologies Stack */}
          {technologies.length > 0 && (
            <section className="detail-tech-section">
              <div className="section-hud-label hud-font">03 // CORE TECHNOLOGIES & RUNTIMES</div>
              <h2 className="detail-section-title">STACK ARCHITECTURE</h2>
              <div className="tech-chips-large">
                {technologies.map((t, idx) => (
                  <span key={idx} className="tech-badge-large hud-font">
                    {t}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Visual Demonstrations / Gallery */}
          {galleryImages.length > 0 && (
            <section className="detail-gallery-section">
              <div className="section-hud-label hud-font">04 // SYSTEM DEMONSTRATIONS & VISUALS</div>
              <h2 className="detail-section-title">TELEMETRY & VISUAL BENCHMARKS</h2>
              <div className="detail-gallery-grid">
                {galleryImages.map((imgSrc, idx) => (
                  <div key={idx} className="gallery-frame">
                    <img
                      src={imgSrc}
                      alt={`${project.title} demonstration ${idx + 1}`}
                      className="gallery-frame-img"
                      loading="lazy"
                    />
                    <div className="gallery-frame-overlay">
                      <span className="hud-font frame-label">
                        SPEC 0{idx + 1} // {project.title.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Bottom Navigation Call to Action */}
          <div className="detail-footer-cta">
            <button
              type="button"
              className="btn-back-large hud-font"
              onClick={() => navigate('/projects')}
            >
              ← RETURN TO ALL SYSTEMS
            </button>
            {hasValidExternal && (
              <a
                href={project.externalUrl}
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
