import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SqlInjection.css';


const DEMO_PAYLOADS = [
  { label: "Classic bypass",     username: "' OR '1'='1",       password: "anything" },
  { label: "Comment bypass",     username: "admin'--",           password: "x" },
  { label: "Always true",        username: "x' OR 1=1--",        password: "x" },
  { label: "Valid credentials",  username: "admin",              password: "admin123" },
];

export default function SqlInjection() {
  const [mode, setMode]           = useState('normal');
  const [username, setUsername]   = useState('');
  const [password, setPassword]   = useState('');
  const [result, setResult]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [demoUsers, setDemoUsers] = useState([]);

  useEffect(() => {
    axios.get('/api/simulate/sql/demo-users')
      .then(r => setDemoUsers(r.data))
      .catch(() => {});
  }, []);

  const run = async () => {
    if (!username || !password) return;
    setLoading(true);
    setResult(null);
    try {
      const { data } = await axios.post('/api/simulate/sql', { username, password, mode });
      setResult(data);
    } catch (e) {
      setResult({ error: e.response?.data?.error || 'Request failed' });
    } finally {
      setLoading(false);
    }
  };

  const applyPayload = (p) => {
    setUsername(p.username);
    setPassword(p.password);
    setMode('injection');
    setResult(null);
  };

  const liveQuery = mode === 'injection'
    ? `SELECT * FROM users\nWHERE username = '${username || '...'}'\nAND   password = '${password || '...'}';`
    : `SELECT * FROM users\nWHERE username = ?\nAND   password = ?;\n-- binds: ['${username || '...'}', '${password || '...'}']`;

  return (
    <div className="page sql-page">
      <div className="container">

        {/* Header */}
        <div className="sim-header">
          <div className="sim-header__icon">💉</div>
          <div>
            <div className="flex gap-4" style={{ marginBottom: '8px' }}>
              <span className="badge badge-danger">Critical — CWE-89</span>
              <span className="badge badge-info">CVSS 9.8</span>
            </div>
            <h1 className="section-title" style={{ marginBottom: '8px' }}>
              SQL Injection <span className="text-gradient">Simulator</span>
            </h1>
            <p className="text-muted">
              Try logging in normally, then switch to Injection Mode to see how a
              crafted payload can bypass authentication entirely.
            </p>
          </div>
        </div>

        <div className="sql-grid">
          {/* Left: Controls */}
          <div className="sql-controls glass-card">

            {/* Mode Toggle */}
            <div className="mode-toggle">
              <button
                id="mode-normal"
                className={`mode-btn ${mode === 'normal' ? 'mode-btn--active mode-btn--safe' : ''}`}
                onClick={() => { setMode('normal'); setResult(null); }}
              >
                🛡️ Normal Mode
              </button>
              <button
                id="mode-injection"
                className={`mode-btn ${mode === 'injection' ? 'mode-btn--active mode-btn--danger' : ''}`}
                onClick={() => { setMode('injection'); setResult(null); }}
              >
                💉 Injection Mode
              </button>
            </div>

            {mode === 'injection' && (
              <div className="payload-chips">
                <p className="text-dim" style={{ fontSize: '0.78rem', marginBottom: '8px' }}>Quick payloads:</p>
                <div className="chips">
                  {DEMO_PAYLOADS.map((p) => (
                    <button
                      key={p.label}
                      className="chip"
                      onClick={() => applyPayload(p)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Inputs */}
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                id="sql-username"
                className="input"
                placeholder={mode === 'injection' ? "' OR '1'='1" : "admin"}
                value={username}
                onChange={e => setUsername(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && run()}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                id="sql-password"
                className="input"
                type={mode === 'injection' ? 'text' : 'password'}
                placeholder={mode === 'injection' ? "anything" : "admin123"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && run()}
              />
            </div>

            <button
              id="sql-run-btn"
              className={`btn w-full ${mode === 'injection' ? 'btn-danger' : 'btn-primary'}`}
              onClick={run}
              disabled={loading || !username || !password}
            >
              {loading ? '⏳ Running...' : mode === 'injection' ? '💉 Execute Injection' : '🔐 Login'}
            </button>

            {/* Demo Users */}
            {demoUsers.length > 0 && (
              <div className="demo-users">
                <p className="text-dim" style={{ fontSize: '0.78rem', marginBottom: '6px' }}>
                  Valid demo accounts:
                </p>
                {demoUsers.map(u => (
                  <button
                    key={u.id}
                    className="demo-user-btn"
                    onClick={() => { setUsername(u.username); setMode('normal'); setResult(null); }}
                  >
                    👤 {u.username}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Live Query + Results */}
          <div className="sql-right">

            {/* Live Query Preview */}
            <div className="glass-card query-card">
              <div className="query-card__header">
                <span className="text-dim" style={{ fontSize: '0.78rem' }}>LIVE SQL QUERY</span>
                <span className={`badge ${mode === 'injection' ? 'badge-danger' : 'badge-success'}`}>
                  {mode === 'injection' ? '⚠️ Unsafe' : '✅ Safe'}
                </span>
              </div>
              <pre className="terminal" style={{ marginTop: '12px', color: mode === 'injection' ? 'var(--color-red)' : 'var(--color-green)' }}>
                {liveQuery}
              </pre>
            </div>

            {/* Result Card */}
            {result && !result.error && (
              <div className={`result-card glass-card ${result.success ? result.injectionDetected ? 'result-card--injected' : 'result-card--success' : 'result-card--fail'}`}>
                <div className="result-card__badge">
                  {result.injectionDetected
                    ? <span className="badge badge-danger">🚨 INJECTION DETECTED</span>
                    : result.success
                      ? <span className="badge badge-success">✅ ACCESS GRANTED</span>
                      : <span className="badge badge-danger">❌ ACCESS DENIED</span>
                  }
                </div>
                <p className="result-card__message">{result.message}</p>
                {result.rowsReturned > 0 && (
                  <p className="result-card__rows">
                    Rows returned: <strong>{result.rowsReturned}</strong>
                    {result.matchedUsers?.length > 0 && ` → ${result.matchedUsers.map(u => u.username).join(', ')}`}
                  </p>
                )}
                {result.vulnerability && (
                  <div className="vuln-info">
                    <div className="vuln-info__title">📚 About this vulnerability</div>
                    <p className="vuln-info__desc">{result.vulnerability.description}</p>
                    {result.vulnerability.prevention && (
                      <>
                        <div className="vuln-info__title" style={{ marginTop: '12px' }}>🛡️ Prevention</div>
                        <ul className="vuln-info__list">
                          {result.vulnerability.prevention.map((p, i) => (
                            <li key={i}>✓ {p}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {result?.error && (
              <div className="result-card glass-card result-card--fail">
                <p className="result-card__message">⚠️ {result.error}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
