import React, { useState, useMemo, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import SectionHeader from '../components/SectionHeader';
import ProjectCard from '../components/ProjectCard';
import { projectCategories } from '../data/projects';
import { fetchPublishedProjects, subscribeToStore } from '../services/storeService';
import { Link, useRouter } from '../context/RouterContext';

export default function Projects() {
  const { navigate } = useRouter();
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [state, setState] = useState({ status: 'loading', data: [] });

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetchPublishedProjects().then((res) => {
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

  const projects = state.data || [];

  // Filter projects by active category tab (hook placed before early returns to preserve hook ordering across renders)
  const filteredProjects = useMemo(() => {
    if (activeCategory === 'ALL') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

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
        <div className="ambient-grain" aria-hidden="true" />
        <div className="ambient-vignette" aria-hidden="true" />
        <main id="main-content" className="main-content" tabIndex="-1">
          <div className="content-wrapper" style={{ textAlign: 'center', padding: '6rem 1.5rem' }}>
            <span className="hud-tag gold">SYSTEM ERROR // UNAVAILABLE</span>
            <p style={{ color: 'var(--silver)', marginTop: '1rem' }}>
              Unable to load the systems catalog. Please retry shortly.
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

  const featuredProject = projects.find((p) => p.featured) || projects[0];

  return (
    <div className="page-container">
      <Navigation />
      <div className="ambient-grain" aria-hidden="true" />
      <div className="ambient-vignette" aria-hidden="true" />

      <main id="main-content" className="main-content" tabIndex="-1">
        <div className="content-wrapper">
          <SectionHeader
            eyebrow="APPLIED SYSTEMS // RESEARCH & TOOLS"
            title="TECHNOLOGY &"
            titleHighlight="SOFTWARE"
            subtitle="Architectural frameworks, autonomous agent heuristics, and real-time graphics pipelines forged inside the Aarkonam engineering pipeline."
          />

          {/* Featured Technology Showcase */}
          {featuredProject && (
            <section className="featured-project-panel text-focused-spotlight" aria-labelledby="featured-project-heading">
              <div className="featured-project-body">
                <div className="panel-badge-row">
                  <span className="hud-tag gold">{featuredProject.category}</span>
                  <span className="hud-tag active">{featuredProject.status}</span>
                  {featuredProject.metric && (
                    <span className="hud-tag metric-badge">{featuredProject.metric}</span>
                  )}
                </div>

                <div className="panel-scope hud-font">{featuredProject.scope}</div>
                <h2 id="featured-project-heading" className="featured-project-title">
                  {featuredProject.title}
                </h2>
                <p className="featured-project-lead">
                  {featuredProject.shortDescription || featuredProject.description}
                </p>

                <div className="featured-project-spec-grid">
                  {featuredProject.metric && (
                    <div className="spec-item">
                      <span className="spec-label hud-font">BENCHMARK PERFORMANCE</span>
                      <span className="spec-value emerald-accent hud-font">{featuredProject.metric}</span>
                    </div>
                  )}
                  {featuredProject.technologies && featuredProject.technologies.length > 0 && (
                    <div className="spec-item">
                      <span className="spec-label hud-font">CORE ARCHITECTURE</span>
                      <span className="spec-value">{featuredProject.technologies.join(' · ')}</span>
                    </div>
                  )}
                </div>

                <div className="featured-project-actions" style={{ marginTop: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {featuredProject.category === 'Web Development' && featuredProject.externalUrl ? (
                    <a
                      href={featuredProject.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                    >
                      VISIT LIVE PLATFORM ↗
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => navigate(`/projects/${featuredProject.slug || featuredProject.id}`)}
                    >
                      INSPECT ARCHITECTURE <span>›</span>
                    </button>
                  )}
                  <Link to="/contact" className="btn-secondary">
                    PARTNER ON APPLIED SYSTEMS
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Category Filter Tabs */}
          <div className="project-categories-bar" role="tablist" aria-label="Project Categories">
            {projectCategories.map((cat) => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`category-tab-btn ${isSelected ? 'tab-active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Filtered Project Cards Grid */}
          <div className="projects-grid text-focused-grid">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>

          {filteredProjects.length === 0 && (
            <div className="empty-filter-state">
              <p className="hud-font">NO RESEARCH ENTRIES CURRENTLY REGISTERED UNDER THIS CATEGORY.</p>
            </div>
          )}

          {/* Research & Collaboration CTA */}
          <section className="research-cta-card">
            <div className="research-cta-content">
              <div className="hud-font cta-eyebrow">TECHNOLOGY LICENSING & INQUIRIES</div>
              <h3 className="cta-heading">PARTNER ON APPLIED SYSTEMS</h3>
              <p className="cta-desc">
                Interested in licensing our rendering pipelines, integrating autonomous AI behavioral frameworks, or collaborating on custom web and simulation software?
              </p>
            </div>
            <Link to="/contact" className="btn-primary">
              INITIATE COLLABORATION <span>›</span>
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
