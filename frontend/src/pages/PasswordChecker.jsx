import React, { useState, useCallback } from 'react';
import axios from 'axios';
import './PasswordChecker.css';

const CHAR_TYPES = [
  { key: 'hasLower',  label: 'a–z', desc: 'Lowercase'  },
  { key: 'hasUpper',  label: 'A–Z', desc: 'Uppercase'  },
  { key: 'hasDigit',  label: '0–9', desc: 'Numbers'    },
  { key: 'hasSymbol', label: '!@#', desc: 'Symbols'    },
];

function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

export default function PasswordChecker() {
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const analyze = useCallback(
    debounce(async (pwd) => {
      setLoading(true);
      try {
        const { data } = await axios.post('/api/simulate/password', { password: pwd });
        setResult(data);
      } catch (_) {}
      finally { setLoading(false); }
    }, 300),
    []
  );

  const handleChange = (e) => {
    const val = e.target.value;
    setPassword(val);
    if (val.length === 0) { setResult(null); return; }
    analyze(val);
  };

  const score      = result?.score ?? 0;
  const barWidth   = `${score}%`;
  const barColor   = result?.color ?? 'var(--color-text-dim)';

  return (
    <div className="page pwd-page">
      <div className="container">

        {/* Header */}
        <div className="sim-header">
          <div className="sim-header__icon">🔐</div>
          <div>
            <div style={{ marginBottom: '8px' }}>
              <span className="badge badge-warning">Interactive Analysis</span>
            </div>
            <h1 className="section-title" style={{ marginBottom: '8px' }}>
              Password Strength <span className="text-gradient">Analyzer</span>
            </h1>
            <p className="text-muted">
              Type a password and see real-time entropy analysis, crack time estimation,
              and personalised security feedback.
            </p>
          </div>
        </div>

        <div className="pwd-grid">
          {/* Left: Input + Strength Bar */}
          <div className="pwd-left glass-card">

            {/* Input */}
            <div className="pwd-input-wrap">
              <label className="form-label">Enter Password</label>
              <div className="pwd-input-row">
                <input
                  id="password-input"
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Type your password here…"
                  value={password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  style={{ paddingRight: '48px' }}
                />
                <button
                  className="pwd-toggle"
                  onClick={() => setShowPwd(!showPwd)}
                  title={showPwd ? 'Hide' : 'Show'}
                >
                  {showPwd ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            {/* Strength Meter */}
            <div className="strength-meter">
              <div className="strength-meter__bar-bg">
                <div
                  className="strength-meter__bar"
                  style={{ width: barWidth, background: barColor, boxShadow: `0 0 12px ${barColor}` }}
                />
              </div>
              <div className="strength-meter__label">
                {result ? (
                  <>
                    <span style={{ color: barColor, fontWeight: 700 }}>
                      {result.emoji} {result.label}
                    </span>
                    <span className="text-dim">{score}/100</span>
                  </>
                ) : (
                  <span className="text-dim">Start typing to analyse…</span>
                )}
              </div>
            </div>

            {/* Crack Time */}
            {result && (
              <div className="crack-time-panel">
                <div className="crack-time-panel__label">⚡ Estimated Crack Time</div>
                <div className="crack-time-panel__value" style={{ color: barColor }}>
                  {result.crackTime?.display}
                </div>
                <div className="crack-time-panel__note text-dim">
                  Assuming 10 billion guesses/second (modern GPU cluster)
                </div>
              </div>
            )}

            {/* Char Type Badges */}
            {result && (
              <div className="char-types">
                {CHAR_TYPES.map(({ key, label, desc }) => (
                  <div
                    key={key}
                    className={`char-badge ${result.charTypes?.[key] ? 'char-badge--on' : 'char-badge--off'}`}
                  >
                    <span className="char-badge__symbol">{label}</span>
                    <span className="char-badge__desc">{desc}</span>
                    <span className="char-badge__check">{result.charTypes?.[key] ? '✓' : '✗'}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Stats Row */}
            {result && (
              <div className="pwd-stats">
                <div className="pwd-stat">
                  <span className="pwd-stat__val">{result.length}</span>
                  <span className="pwd-stat__label">Length</span>
                </div>
                <div className="pwd-stat">
                  <span className="pwd-stat__val">{result.entropy}</span>
                  <span className="pwd-stat__label">Entropy (bits)</span>
                </div>
                <div className="pwd-stat">
                  <span className="pwd-stat__val">{result.poolSize}</span>
                  <span className="pwd-stat__label">Character Pool</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Feedback + Prevention */}
          <div className="pwd-right">

            {/* Feedback */}
            {result?.feedback?.length > 0 && (
              <div className="glass-card feedback-card">
                <h3 className="feedback-card__title">📋 Feedback</h3>
                <div className="feedback-list">
                  {result.feedback.map((f, i) => (
                    <div key={i} className={`feedback-item feedback-item--${f.type}`}>
                      <span className="feedback-item__icon">
                        {f.type === 'success' ? '✅' : f.type === 'error' ? '❌' : '⚠️'}
                      </span>
                      <span>{f.msg}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Prevention Tips */}
            {result && (
              <div className="glass-card prevention-card">
                <h3 className="feedback-card__title">🛡️ Best Practices</h3>
                <ul className="prevention-list">
                  {result.prevention?.map((tip, i) => (
                    <li key={i} className="prevention-item">
                      <span className="prevention-item__num">{String(i + 1).padStart(2, '0')}</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Empty state */}
            {!result && (
              <div className="glass-card empty-state">
                <p style={{ fontSize: '4rem', textAlign: 'center', marginBottom: '12px' }}>🔒</p>
                <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.9rem' }}>
                  Your analysis will appear here as you type. We never store your password — analysis is performed server-side with no logging of the actual value.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
