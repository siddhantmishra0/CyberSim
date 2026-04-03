import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './MitmSimulator.css';

const ATTACK_ICONS = { arp_spoof: '📡', ssl_strip: '🔓', dns_poison: '☠️', wifi_evil: '📶' };
const STATUS_CLASS = {
  intercepted      : 'step--intercepted',
  intercepted_safe : 'step--safe',
  modified         : 'step--modified',
  blocked          : 'step--blocked',
  breached         : 'step--danger',
  damage           : 'step--danger',
  safe             : 'step--safe',
  success          : 'step--success',
};

export default function MitmSimulator() {
  const [scenario, setScenario]       = useState(null);
  const [attackType, setAttackType]   = useState('arp_spoof');
  const [message, setMessage]         = useState('Transfer $500 to account 1234');
  const [encrypted, setEncrypted]     = useState(false);
  const [result, setResult]           = useState(null);
  const [loading, setLoading]         = useState(false);
  const [animStep, setAnimStep]       = useState(-1);

  useEffect(() => {
    axios.get('/api/simulate/mitm/scenario').then(r => setScenario(r.data)).catch(() => {});
  }, []);

  const runAttack = async () => {
    setLoading(true); setResult(null); setAnimStep(-1);
    try {
      const { data } = await axios.post('/api/simulate/mitm/attack', { attackType, message, encrypted });
      setResult(data);
      // Animate steps one by one
      data.timeline.forEach((_, i) => {
        setTimeout(() => setAnimStep(i), i * 800);
      });
    } catch (e) {
      setResult({ error: 'Simulation failed' });
    } finally { setLoading(false); }
  };

  const actors = scenario?.actors || {};

  return (
    <div className="page mitm-page">
      <div className="container">

        {/* Header */}
        <div className="sim-header">
          <div className="sim-header__icon">🕵️</div>
          <div>
            <div className="flex gap-4" style={{ marginBottom: '8px' }}>
              <span className="badge badge-danger">Man-in-the-Middle</span>
              <span className="badge badge-warning">Network Attack</span>
            </div>
            <h1 className="section-title" style={{ marginBottom: '8px' }}>
              MITM Attack <span className="text-gradient">Simulator</span>
            </h1>
            <p className="text-muted">
              Watch how a hacker intercepts and modifies messages between a user and server.
              Toggle encryption to see how it prevents the attack.
            </p>
          </div>
        </div>

        <div className="mitm-grid">
          {/* Left: Config */}
          <div className="mitm-controls glass-card">

            {/* Attack Type */}
            <div className="form-label" style={{ marginBottom: '10px' }}>Attack Type</div>
            <div className="attack-types">
              {scenario?.attackTypes?.map(a => (
                <button
                  key={a.id}
                  id={`attack-${a.id}`}
                  className={`attack-type-btn ${attackType === a.id ? 'attack-type-btn--active' : ''}`}
                  onClick={() => { setAttackType(a.id); setResult(null); setAnimStep(-1); }}
                >
                  <span className="attack-type-btn__icon">{a.icon}</span>
                  <div>
                    <div className="attack-type-btn__label">{a.label}</div>
                    <div className={`badge ${a.difficulty === 'Easy' ? 'badge-success' : a.difficulty === 'Medium' ? 'badge-warning' : 'badge-danger'}`} style={{ fontSize: '0.6rem', padding: '1px 6px' }}>
                      {a.difficulty}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Message */}
            <div style={{ marginTop: '20px' }}>
              <label className="form-label">Intercepted Message</label>
              <textarea
                id="mitm-message"
                className="input"
                style={{ marginTop: '8px', resize: 'vertical', minHeight: '80px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}
                value={message}
                onChange={e => { setMessage(e.target.value); setResult(null); setAnimStep(-1); }}
                rows={3}
              />
            </div>

            {/* Encryption toggle */}
            <div className="encrypt-toggle" onClick={() => { setEncrypted(!encrypted); setResult(null); setAnimStep(-1); }}>
              <div className={`encrypt-toggle__switch ${encrypted ? 'encrypt-toggle__switch--on' : ''}`}>
                <div className="encrypt-toggle__knob" />
              </div>
              <div>
                <div className="encrypt-toggle__label">
                  {encrypted ? '🔒 Encryption ON (TLS/HTTPS)' : '🔓 Encryption OFF (Plain HTTP)'}
                </div>
                <div className="encrypt-toggle__hint text-dim">
                  {encrypted ? 'Hacker sees ciphertext only — cannot read or modify' : 'Message travels in plain text — hacker can intercept & modify'}
                </div>
              </div>
            </div>

            <button
              id="mitm-run-btn"
              className={`btn w-full ${encrypted ? 'btn-primary' : 'btn-danger'}`}
              style={{ marginTop: '16px' }}
              onClick={runAttack}
              disabled={loading || !message.trim()}
            >
              {loading ? '⚡ Simulating…' : encrypted ? '🔒 Run (Encrypted)' : '💥 Launch Attack'}
            </button>
          </div>

          {/* Right: Visual + Result */}
          <div className="mitm-right">

            {/* Network Visual */}
            <div className="glass-card network-visual">
              <div className="form-label" style={{ marginBottom: '16px' }}>🌐 Network Topology</div>
              <div className="network-nodes">
                {Object.values(actors).map((actor, i) => (
                  <React.Fragment key={actor.id}>
                    <div className={`network-node ${result && actor.id === 'hacker' ? encrypted ? 'network-node--blocked' : 'network-node--active' : ''}`}
                      style={{ '--node-color': actor.color }}>
                      <div className="network-node__icon">{actor.icon}</div>
                      <div className="network-node__label">{actor.label}</div>
                      <div className="network-node__ip text-mono text-dim">{actor.ip}</div>
                    </div>
                    {i < Object.values(actors).length - 1 && (
                      <div className={`network-arrow ${result ? encrypted ? 'network-arrow--safe' : 'network-arrow--danger' : ''}`}>
                        {result && !encrypted && <span className="network-arrow__intercept">⚡</span>}
                        →
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
              {result && (
                <div className={`network-status ${result.wasModified ? 'network-status--danger' : 'network-status--safe'}`}>
                  {result.wasModified
                    ? `🚨 Attack successful — message modified!`
                    : encrypted
                      ? `✅ Encryption blocked the attack — message intact`
                      : `📡 Message intercepted but not modified`}
                </div>
              )}
            </div>

            {/* Timeline Steps */}
            {result && !result.error && (
              <div className="glass-card mitm-timeline">
                <div className="form-label" style={{ marginBottom: '16px' }}>⚡ Attack Timeline</div>

                {result.timeline.map((step, i) => (
                  <div
                    key={i}
                    className={`mitm-step ${STATUS_CLASS[step.status] || ''} ${animStep >= i ? 'mitm-step--visible' : 'mitm-step--hidden'}`}
                  >
                    <div className="mitm-step__num">{step.step}</div>
                    <div className="mitm-step__body">
                      <div className="mitm-step__actor">{step.actor}</div>
                      <div className="mitm-step__event">{step.event}</div>
                      <div className="mitm-step__detail text-dim">{step.detail}</div>
                    </div>
                    <div className={`mitm-step__status-dot status-${step.status}`} />
                  </div>
                ))}

                {/* Before/After */}
                {result.wasModified && (
                  <div className="message-diff">
                    <div className="message-diff__row">
                      <span className="message-diff__label" style={{ color: 'var(--color-green)' }}>Alice sent:</span>
                      <code className="message-diff__text" style={{ color: 'var(--color-green)' }}>{result.originalMessage}</code>
                    </div>
                    <div className="message-diff__row">
                      <span className="message-diff__label" style={{ color: 'var(--color-red)' }}>Server received:</span>
                      <code className="message-diff__text" style={{ color: 'var(--color-red)' }}>{result.modifiedMessage}</code>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Attack Info + Prevention */}
            {result?.attackInfo && (
              <div className="glass-card attack-info">
                <div className="form-label" style={{ marginBottom: '12px' }}>
                  {ATTACK_ICONS[attackType]} {result.attackInfo.name}
                </div>
                <p className="text-muted" style={{ fontSize: '0.85rem', lineHeight: 1.7, marginBottom: '12px' }}>
                  {result.attackInfo.description}
                </p>
                <div className="attack-info__row">
                  <span className="text-dim" style={{ fontSize: '0.78rem' }}>Real-world context:</span>
                  <span style={{ fontSize: '0.82rem' }}>{result.attackInfo.realWorld}</span>
                </div>
                <div className="attack-info__row" style={{ marginTop: '6px' }}>
                  <span className="text-dim" style={{ fontSize: '0.78rem' }}>Detection:</span>
                  <span style={{ fontSize: '0.82rem' }}>{result.attackInfo.detection}</span>
                </div>

                <div className="form-label" style={{ margin: '16px 0 8px' }}>🛡️ Prevention</div>
                <div className={`key-takeaway ${result.encrypted ? 'key-takeaway--good' : 'key-takeaway--bad'}`}>
                  {result.prevention?.keyTakeaway}
                </div>
                <ul style={{ listStyle: 'none', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {result.prevention?.specific?.map((p, i) => (
                    <li key={i} style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', display: 'flex', gap: '8px' }}>
                      <span style={{ color: 'var(--color-primary)', flexShrink: 0 }}>→</span> {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Empty state */}
            {!result && (
              <div className="glass-card empty-state">
                <div style={{ fontSize: '3.5rem', textAlign: 'center', marginBottom: '12px' }}>🕵️</div>
                <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.9rem' }}>
                  Choose an attack type, enter a message, then click <strong>Launch Attack</strong> to see the MITM simulation unfold step by step.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
