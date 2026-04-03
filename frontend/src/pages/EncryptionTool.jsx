import React, { useState } from 'react';
import axios from 'axios';
import './EncryptionTool.css';

const ALGORITHMS = [
  { id: 'sha256', label: 'SHA-256',  icon: '🔢', color: '#00d2ff', desc: 'Cryptographic hash · One-way · 256-bit' },
  { id: 'md5',    label: 'MD5',      icon: '⚠️',  color: '#ff6b35', desc: 'Deprecated hash · Broken · 128-bit' },
  { id: 'bcrypt', label: 'bcrypt',   icon: '🧂', color: '#00ff88', desc: 'Password hash · Salted · Adaptive' },
  { id: 'base64', label: 'Base64',   icon: '↔️',  color: '#ffd60a', desc: 'Encoding only · Reversible · NOT secure' },
];

export default function EncryptionTool() {
  const [text, setText]         = useState('');
  const [algo, setAlgo]         = useState('sha256');
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [copied, setCopied]     = useState(false);

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const { data } = await axios.post('/api/simulate/encrypt', { text, algorithm: algo });
      setResult(data);
    } catch (e) {
      setResult({ error: e.response?.data?.error || 'Request failed' });
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    if (result?.output) {
      navigator.clipboard.writeText(result.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const selected = ALGORITHMS.find(a => a.id === algo);

  return (
    <div className="page enc-page">
      <div className="container">

        {/* Header */}
        <div className="sim-header">
          <div className="sim-header__icon">🔒</div>
          <div>
            <div style={{ marginBottom: '8px' }}>
              <span className="badge badge-info">Educational</span>
            </div>
            <h1 className="section-title" style={{ marginBottom: '8px' }}>
              Encryption <span className="text-gradient">Demonstration</span>
            </h1>
            <p className="text-muted">
              See how plain text is transformed by different cryptographic algorithms.
              Understand the difference between hashing, encoding, and true encryption.
            </p>
          </div>
        </div>

        {/* Algorithm Picker */}
        <div className="algo-grid">
          {ALGORITHMS.map((a) => (
            <button
              key={a.id}
              id={`algo-${a.id}`}
              className={`algo-card glass-card ${algo === a.id ? 'algo-card--active' : ''}`}
              style={{ '--algo-color': a.color }}
              onClick={() => { setAlgo(a.id); setResult(null); }}
            >
              <span className="algo-card__icon">{a.icon}</span>
              <span className="algo-card__label">{a.label}</span>
              <span className="algo-card__desc">{a.desc}</span>
            </button>
          ))}
        </div>

        <div className="enc-grid">
          {/* Left: Input */}
          <div className="enc-input-col glass-card">
            <label className="form-label">Plain Text Input</label>
            <textarea
              id="encrypt-input"
              className="input enc-textarea"
              placeholder="Enter any text to encrypt / hash…"
              value={text}
              onChange={e => setText(e.target.value)}
              rows={6}
            />
            <div className="enc-meta">
              <span className="text-dim" style={{ fontSize: '0.78rem' }}>
                {text.length} characters · Algorithm: <strong style={{ color: selected?.color }}>{selected?.label}</strong>
              </span>
              <button
                id="encrypt-btn"
                className="btn btn-primary"
                onClick={run}
                disabled={loading || !text.trim()}
              >
                {loading ? '⏳ Processing…' : '🔒 Process'}
              </button>
            </div>
          </div>

          {/* Right: Output */}
          <div className="enc-output-col glass-card">
            <div className="enc-output-header">
              <label className="form-label">Output</label>
              {result?.output && (
                <button className="btn btn-outline" style={{ padding: '4px 12px', fontSize: '0.78rem' }} onClick={copy}>
                  {copied ? '✅ Copied!' : '📋 Copy'}
                </button>
              )}
            </div>

            {result && !result.error ? (
              <div className="enc-result">
                {/* Output hash/encoding */}
                <div
                  className="enc-result__output"
                  style={{ borderColor: `${selected?.color}40` }}
                >
                  <span className="enc-result__label text-dim">
                    {result.type}
                  </span>
                  <code className="enc-result__code" style={{ color: selected?.color }}>
                    {result.output}
                  </code>
                  {result.outputLength && (
                    <span className="text-dim" style={{ fontSize: '0.78rem' }}>
                      {result.outputLength} characters
                    </span>
                  )}
                </div>

                {/* Reversible badge */}
                <div className="enc-flags">
                  <span className={`badge ${result.isReversible ? 'badge-warning' : 'badge-success'}`}>
                    {result.isReversible ? '↔️ Reversible (Encoding)' : '🔒 One-Way (Not Reversible)'}
                  </span>
                  {result.isReversible === false && <span className="badge badge-info">🔐 One-Way Function</span>}
                </div>

                {/* bcrypt parts breakdown */}
                {result.parts && (
                  <div className="bcrypt-breakdown">
                    <div className="bcrypt-breakdown__title">🧂 bcrypt Hash Breakdown</div>
                    <div className="bcrypt-breakdown__row"><span>Algorithm</span><code>{result.parts.algorithm}</code></div>
                    <div className="bcrypt-breakdown__row"><span>Cost Factor</span><code>{result.parts.costFactor}</code></div>
                    <div className="bcrypt-breakdown__row"><span>Salt</span><code style={{ wordBreak: 'break-all' }}>{result.parts.salt}</code></div>
                    <div className="bcrypt-breakdown__row"><span>Hash</span><code style={{ wordBreak: 'break-all' }}>{result.parts.checksum}</code></div>
                    {result.verified && <div className="text-dim" style={{ fontSize: '0.8rem', marginTop: '6px' }}>✅ Verified — bcrypt confirmed the hash matches the original</div>}
                  </div>
                )}

                {/* Base64 decoded */}
                {result.decoded && (
                  <div className="enc-result__output" style={{ borderColor: 'rgba(255,214,10,0.3)' }}>
                    <span className="enc-result__label text-dim">Decoded back to plain text</span>
                    <code className="enc-result__code" style={{ color: 'var(--color-yellow)' }}>{result.decoded}</code>
                  </div>
                )}

                {/* SHA-256 avalanche demo */}
                {result.demo?.altered && (
                  <div className="avalanche-demo">
                    <div className="avalanche-demo__title">⚡ Avalanche Effect Demo</div>
                    <div className="avalanche-demo__row">
                      <span>Original text</span>
                      <code>{text}</code>
                      <code style={{ color: 'var(--color-primary)', wordBreak: 'break-all' }}>{result.output}</code>
                    </div>
                    <div className="avalanche-demo__row">
                      <span>Text + "x"</span>
                      <code>{text}x</code>
                      <code style={{ color: 'var(--color-accent-2)', wordBreak: 'break-all' }}>{result.demo.altered}</code>
                    </div>
                    <p className="text-dim" style={{ fontSize: '0.78rem', marginTop: '6px' }}>
                      Tiny input change → completely different hash (avalanche effect)
                    </p>
                  </div>
                )}

                {/* Description */}
                <div className="enc-desc">
                  <div className="enc-desc__title">📚 About {result.algorithm?.toUpperCase()}</div>
                  <p>{result.description}</p>
                  {result.strength   && <p className="enc-desc__note">✅ {result.strength}</p>}
                  {result.weakness   && <p className="enc-desc__note" style={{ color: 'var(--color-red)' }}>⚠️  {result.weakness}</p>}
                  {result.severity   && <p className="enc-desc__note" style={{ color: 'var(--color-orange)' }}>{result.severity}</p>}
                  {result.useCase    && <p className="text-dim" style={{ fontSize: '0.82rem', marginTop: '6px' }}>Use case: {result.useCase}</p>}
                </div>
              </div>
            ) : result?.error ? (
              <p className="text-muted" style={{ color: 'var(--color-red)' }}>⚠️ {result.error}</p>
            ) : (
              <div className="enc-empty">
                <div style={{ fontSize: '3.5rem' }}>🔒</div>
                <p className="text-muted">Enter text and click Process to see the output</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
