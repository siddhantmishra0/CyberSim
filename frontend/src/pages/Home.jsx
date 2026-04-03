import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FlashlightCursor from '../components/FlashlightCursor';
import './Home.css';

const simulations = [
  {
    icon: '💉', title: 'SQL Injection', desc: 'Simulate login bypass attacks using injection payloads. Learn how parameterized queries prevent database breaches.',
    path: '/sql', color: '#ff4d6d', glow: 'rgba(255, 77, 109, 0.3)', tag: 'Critical', badge: 'badge-danger',
  },
  {
    icon: '🔐', title: 'Password Strength', desc: 'Analyze password entropy, character diversity, and estimated crack time with a live strength meter.',
    path: '/password', color: '#ffd60a', glow: 'rgba(255, 214, 10, 0.3)', tag: 'Interactive', badge: 'badge-warning',
  },
  {
    icon: '🔒', title: 'Encryption Demo', desc: 'See the difference between plain text and cryptographic hashing. Experiment with SHA-256 and bcrypt.',
    path: '/encrypt', color: '#00d2ff', glow: 'rgba(0, 210, 255, 0.3)', tag: 'Educational', badge: 'badge-info',
  },
  {
    icon: '🎣', title: 'Phishing Detector', desc: 'Identify phishing emails and fake websites. Learn the visual cues attackers use to trick victims.',
    path: '/phishing', color: '#00ff88', glow: 'rgba(0, 255, 136, 0.3)', tag: 'Awareness', badge: 'badge-success',
  },
  {
    icon: '🔑', title: 'Role-Based Access Control', desc: 'Simulate Admin, User and Guest permissions — then trigger a privilege escalation breach to see what goes wrong.',
    path: '/rbac', color: '#ff6b35', glow: 'rgba(255, 107, 53, 0.3)', tag: 'CWE-269', badge: 'badge-danger',
  },
  {
    icon: '🕵️', title: 'MITM Attack', desc: 'Watch a hacker intercept and modify network messages. Toggle encryption to see TLS neutralise the attack in real time.',
    path: '/mitm', color: '#7928ca', glow: 'rgba(121, 40, 202, 0.3)', tag: 'Network', badge: 'badge-info',
  },
];

const stats = [
  { value: '6', label: 'Simulations', icon: '🧪' },
  { value: '100%', label: 'Safe Environment', icon: '🛡️' },
  { value: '∞', label: 'Learning Potential', icon: '📚' },
];

// Typing animation hook
function useTypingEffect(texts, speed = 80, pause = 2000) {
  const [displayed, setDisplayed] = useState('');
  const [textIdx, setTextIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = texts[textIdx];
    let timeout;

    if (!deleting && charIdx < current.length) {
      timeout = setTimeout(() => setCharIdx(c => c + 1), speed);
    } else if (!deleting && charIdx === current.length) {
      timeout = setTimeout(() => setDeleting(true), pause);
    } else if (deleting && charIdx > 0) {
      timeout = setTimeout(() => setCharIdx(c => c - 1), speed / 2);
    } else if (deleting && charIdx === 0) {
      setDeleting(false);
      setTextIdx(i => (i + 1) % texts.length);
    }

    setDisplayed(current.slice(0, charIdx));
    return () => clearTimeout(timeout);
  }, [charIdx, deleting, textIdx, texts, speed, pause]);

  return displayed;
}

export default function Home() {
  const typed = useTypingEffect([
    "SQL Injection",
    "Phishing Attacks",
    "Weak Passwords",
    "Data Breaches",
    "Social Engineering",
  ]);

  return (
    <div className="home page">
      <FlashlightCursor />
      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="hero container">
        <div className="hero__tag badge badge-info animate-fade-up">
          🛡️ &nbsp; Educational Security Platform
        </div>

        <h1 className="hero__title animate-fade-up" style={{ animationDelay: '0.1s' }}>
          Understand &amp; Prevent
          <br />
          <span className="text-gradient">Cyber Attacks</span>
        </h1>

        <div className="hero__typing animate-fade-up" style={{ animationDelay: '0.2s' }}>
          <span className="text-muted">Simulating: </span>
          <span className="typed-text">{typed}</span>
          <span className="cursor">|</span>
        </div>

        <p className="hero__desc animate-fade-up" style={{ animationDelay: '0.3s' }}>
          An interactive platform that demonstrates real-world cyber vulnerabilities
          in a fully controlled, safe environment. Learn how attacks work — and how
          to stop them.
        </p>

        <div className="hero__cta animate-fade-up" style={{ animationDelay: '0.4s' }}>
          <Link to="/sql" className="btn btn-primary">
            Start Simulating →
          </Link>
          <a href="#simulations" className="btn btn-outline">
            Explore Modules
          </a>
        </div>

        {/* Stats row */}
        <div className="hero__stats animate-fade-up" style={{ animationDelay: '0.5s' }}>
          {stats.map(({ value, label, icon }) => (
            <div key={label} className="stat-item">
              <span className="stat-icon">{icon}</span>
              <span className="stat-value">{value}</span>
              <span className="stat-label">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Simulation Cards ──────────────────────────────────── */}
      <section id="simulations" className="sims-section container">
        <div style={{ textAlign: 'center' }}>
          <h2 className="section-title">
            Simulation <span className="text-gradient">Modules</span>
          </h2>
          <p className="section-subtitle" style={{ margin: '0 auto var(--space-12)' }}>
            Each module is a hands-on lab. Try the attack, see the result, and learn the defense.
          </p>
        </div>

        <div className="grid-3">
          {simulations.map((sim, i) => (
            <Link
              key={sim.path}
              to={sim.path}
              className="sim-card glass-card"
              style={{
                '--card-color': sim.color,
                '--card-glow': sim.glow,
                animationDelay: `${i * 0.1}s`,
              }}
            >
              <div className="sim-card__header">
                <span className="sim-card__icon">{sim.icon}</span>
                <span className={`badge ${sim.badge}`}>{sim.tag}</span>
              </div>
              <h3 className="sim-card__title">{sim.title}</h3>
              <p className="sim-card__desc">{sim.desc}</p>
              <div className="sim-card__footer">
                <span className="sim-card__cta">Launch Simulation →</span>
              </div>
              <div className="sim-card__glow" />
            </Link>
          ))}
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────────── */}
      <section className="how-section container">
        <div style={{ textAlign: 'center' }}>
          <h2 className="section-title">
            How It <span className="text-gradient">Works</span>
          </h2>
          <p className="section-subtitle" style={{ margin: '0 auto var(--space-12)' }}>
            A simple 3-step process to understand and defend against cyber threats.
          </p>
        </div>

        <div className="grid-3">
          {[
            { step: '01', icon: '🎯', title: 'Select a Module', desc: 'Choose from SQL Injection, Password Analysis, Encryption, or Phishing Detection.' },
            { step: '02', icon: '⚡', title: 'Run the Simulation', desc: 'Interact with realistic attack scenarios and see instant feedback on what\'s happening.' },
            { step: '03', icon: '🧠', title: 'Learn the Defense', desc: 'Every result includes a detailed explanation of the vulnerability and how to prevent it.' },
          ].map(({ step, icon, title, desc }) => (
            <div key={step} className="how-card glass-card">
              <div className="how-card__step">{step}</div>
              <div className="how-card__icon">{icon}</div>
              <h3 className="how-card__title">{title}</h3>
              <p className="how-card__desc text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="home-footer">
        <div className="container">
          <div className="divider" />
          <div className="home-footer__inner">
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>
              🛡️ <strong style={{ color: 'var(--color-primary)' }}>CyberSim</strong> — Educational Cybersecurity Platform. No real attacks are performed.
            </span>
            <span className="text-dim" style={{ fontSize: '0.8rem' }}>
              Built with React + Node.js + MySQL
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
