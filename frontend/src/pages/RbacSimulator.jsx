import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './RbacSimulator.css';

const SCENARIO_RESOURCES = [
  { id: "user_data",   label: "View User Data",    icon: "📄" },
  { id: "reports",     label: "Edit Reports",       icon: "✏️" },
  { id: "delete_data", label: "Delete Records",     icon: "🗑️" },
  { id: "user_mgmt",   label: "Manage Users",       icon: "👥" },
  { id: "audit_log",   label: "Access Audit Logs",  icon: "📋" },
];

const ROLES_META = {
  guest: { color: "#8899bb", icon: "👥" },
  user:  { color: "#00d2ff", icon: "👤" },
  admin: { color: "#ff4d6d", icon: "👑" },
};

export default function RbacSimulator() {
  const [rolesData, setRolesData]     = useState(null);
  const [selectedRole, setRole]       = useState("guest");
  const [selectedRes, setRes]         = useState("user_data");
  const [checkResult, setCheckResult] = useState(null);
  const [breachResult, setBreachResult] = useState(null);
  const [checkLoading, setCheckLoading] = useState(false);
  const [breachLoading, setBreachLoading] = useState(false);
  const [tab, setTab]                 = useState("access"); // "access" | "breach"

  useEffect(() => {
    axios.get('/api/simulate/rbac/roles').then(r => setRolesData(r.data)).catch(() => {});
  }, []);

  const checkAccess = async () => {
    setCheckLoading(true);
    setCheckResult(null);
    try {
      const { data } = await axios.post('/api/simulate/rbac/check', {
        role: selectedRole, resource: selectedRes,
      });
      setCheckResult(data);
    } catch (e) {
      setCheckResult({ error: e.response?.data?.error || 'Request failed' });
    } finally { setCheckLoading(false); }
  };

  const simulateBreach = async () => {
    setBreachLoading(true);
    setBreachResult(null);
    try {
      const { data } = await axios.post('/api/simulate/rbac/breach', {
        victimRole: "guest", attackerRole: "admin",
      });
      setBreachResult(data);
    } catch (e) {
      setBreachResult({ error: 'Simulation failed' });
    } finally { setBreachLoading(false); }
  };

  const roles = rolesData?.roles || {};

  return (
    <div className="page rbac-page">
      <div className="container">

        {/* Header */}
        <div className="sim-header">
          <div className="sim-header__icon">🔑</div>
          <div>
            <div className="flex gap-4" style={{ marginBottom: '8px' }}>
              <span className="badge badge-warning">CWE-269</span>
              <span className="badge badge-danger">Privilege Escalation</span>
            </div>
            <h1 className="section-title" style={{ marginBottom: '8px' }}>
              Role-Based Access <span className="text-gradient">Control</span>
            </h1>
            <p className="text-muted">
              Simulate how access permissions work across Admin, User, and Guest roles —
              then see what happens when a Guest gains Admin privileges.
            </p>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="rbac-tabs">
          <button className={`rbac-tab ${tab === 'access' ? 'rbac-tab--active' : ''}`} onClick={() => setTab('access')}>
            🔐 Access Checker
          </button>
          <button className={`rbac-tab ${tab === 'breach' ? 'rbac-tab--active rbac-tab--danger' : ''}`} onClick={() => setTab('breach')}>
            💥 Breach Simulation
          </button>
        </div>

        {tab === 'access' && (
          <div className="rbac-grid">
            {/* Left: Role + Resource picker */}
            <div className="rbac-controls glass-card">

              {/* Role Cards */}
              <div className="form-label" style={{ marginBottom: '12px' }}>Select Role</div>
              <div className="role-cards">
                {Object.entries(ROLES_META).map(([key, meta]) => (
                  <button
                    key={key}
                    id={`role-${key}`}
                    className={`role-card ${selectedRole === key ? 'role-card--active' : ''}`}
                    style={{ '--role-color': meta.color }}
                    onClick={() => { setRole(key); setCheckResult(null); }}
                  >
                    <span className="role-card__icon">{meta.icon}</span>
                    <span className="role-card__label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                    {roles[key] && (
                      <div className="role-card__perms">
                        {roles[key].permissions.map(p => (
                          <span key={p} className="perm-tag">{p}</span>
                        ))}
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Resource Picker */}
              <div className="form-label" style={{ margin: '20px 0 12px' }}>Select Resource</div>
              <div className="resource-list">
                {SCENARIO_RESOURCES.map(r => (
                  <button
                    key={r.id}
                    id={`resource-${r.id}`}
                    className={`resource-btn ${selectedRes === r.id ? 'resource-btn--active' : ''}`}
                    onClick={() => { setRes(r.id); setCheckResult(null); }}
                  >
                    <span>{r.icon}</span>
                    <span>{r.label}</span>
                  </button>
                ))}
              </div>

              <button
                id="rbac-check-btn"
                className="btn btn-primary w-full"
                style={{ marginTop: '20px' }}
                onClick={checkAccess}
                disabled={checkLoading}
              >
                {checkLoading ? '⏳ Checking…' : '🔍 Check Access'}
              </button>
            </div>

            {/* Right: Result */}
            <div className="rbac-result-col">
              {checkResult && !checkResult.error ? (
                <div className={`access-result glass-card ${checkResult.allowed ? 'access-result--allowed' : 'access-result--denied'}`}>
                  <div className="access-result__verdict">
                    <span className="access-result__icon">{checkResult.allowed ? '✅' : '🚫'}</span>
                    <div>
                      <div className="access-result__label">
                        {checkResult.allowed ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                      </div>
                      <div className="access-result__msg">{checkResult.verdict}</div>
                    </div>
                  </div>

                  <div className="access-perm-grid">
                    <div className="access-perm-item">
                      <span className="text-dim">Role</span>
                      <span style={{ color: ROLES_META[checkResult.role]?.color }}>
                        {ROLES_META[checkResult.role]?.icon} {checkResult.roleLabel}
                      </span>
                    </div>
                    <div className="access-perm-item">
                      <span className="text-dim">Resource</span>
                      <span>{checkResult.resource}</span>
                    </div>
                    <div className="access-perm-item">
                      <span className="text-dim">Required Permission</span>
                      <code className="perm-tag" style={{ fontSize: '0.82rem' }}>{checkResult.requiredPerm}</code>
                    </div>
                    <div className="access-perm-item">
                      <span className="text-dim">Role Has It?</span>
                      <span style={{ color: checkResult.allowed ? 'var(--color-green)' : 'var(--color-red)', fontWeight: 700 }}>
                        {checkResult.allowed ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>

                  <div className="access-perms-list">
                    <div className="text-dim" style={{ fontSize: '0.78rem', marginBottom: '6px' }}>All {checkResult.roleLabel} permissions:</div>
                    <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                      {checkResult.rolePermissions.map(p => (
                        <span key={p} className="perm-tag perm-tag--on">{p}</span>
                      ))}
                    </div>
                  </div>

                  <p className="text-muted" style={{ fontSize: '0.83rem' }}>{checkResult.description}</p>
                </div>
              ) : checkResult?.error ? (
                <div className="glass-card" style={{ padding: '20px', color: 'var(--color-red)' }}>⚠️ {checkResult.error}</div>
              ) : (
                <div className="glass-card empty-state">
                  <div style={{ fontSize: '3.5rem', textAlign: 'center', marginBottom: '12px' }}>🔑</div>
                  <p className="text-muted" style={{ textAlign: 'center' }}>
                    Select a role and resource, then click <strong>Check Access</strong> to see if the action is permitted.
                  </p>
                </div>
              )}

              {/* Permission Matrix */}
              {rolesData && (
                <div className="glass-card perm-matrix">
                  <div className="form-label" style={{ marginBottom: '16px' }}>📊 Full Permission Matrix</div>
                  <div className="matrix-table">
                    <div className="matrix-header">
                      <span>Resource</span>
                      {Object.keys(ROLES_META).map(r => (
                        <span key={r} style={{ color: ROLES_META[r].color }}>{ROLES_META[r].icon} {r}</span>
                      ))}
                    </div>
                    {SCENARIO_RESOURCES.map(res => {
                      const reqPerm = rolesData.resources?.find(r => r.id === res.id)?.requiredPermission;
                      return (
                        <div key={res.id} className="matrix-row">
                          <span>{res.icon} {res.label}</span>
                          {Object.keys(ROLES_META).map(roleKey => (
                            <span key={roleKey} className={roles[roleKey]?.permissions.includes(reqPerm) ? 'matrix-cell--yes' : 'matrix-cell--no'}>
                              {roles[roleKey]?.permissions.includes(reqPerm) ? '✅' : '❌'}
                            </span>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'breach' && (
          <div className="breach-section">
            <div className="breach-intro glass-card">
              <div className="breach-intro__title">🚨 Privilege Escalation Simulation</div>
              <p className="text-muted">
                This simulation shows what happens when a <strong style={{ color: ROLES_META.guest.color }}>👥 Guest</strong> account
                illegitimately gains <strong style={{ color: ROLES_META.admin.color }}>👑 Admin</strong> access
                — a real-world attack known as <strong>Privilege Escalation (CWE-269)</strong>.
              </p>
              <button
                id="breach-btn"
                className="btn btn-danger"
                style={{ marginTop: '16px' }}
                onClick={simulateBreach}
                disabled={breachLoading}
              >
                {breachLoading ? '⚡ Simulating…' : '💥 Simulate Breach'}
              </button>
            </div>

            {breachResult && !breachResult.error && (
              <div className="breach-result animate-fade-up">
                {/* Attack Header */}
                <div className="breach-header glass-card">
                  <div className="flex items-center gap-4">
                    <span className="badge badge-danger">{breachResult.severity}</span>
                    <span className="text-dim">{breachResult.cwe}</span>
                  </div>
                  <div className="breach-header__title">
                    👥 Guest <span style={{ color: 'var(--color-red)' }}>→</span> 👑 Admin
                  </div>
                  <div className="breach-gained">
                    <div className="text-dim" style={{ fontSize: '0.78rem', marginBottom: '8px' }}>Illegitimately gained permissions:</div>
                    <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                      {breachResult.gainedPerms.map(p => (
                        <span key={p} className="perm-tag perm-tag--danger">{p}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="glass-card breach-timeline">
                  <div className="form-label" style={{ marginBottom: '16px' }}>⚡ Attack Timeline</div>
                  {breachResult.breachTimeline.map((t, i) => (
                    <div key={i} className={`timeline-step ${i === 1 ? 'timeline-step--attack' : i === 3 ? 'timeline-step--damage' : ''}`}>
                      <div className="timeline-step__num">{t.step}</div>
                      <div className="timeline-step__content">
                        <div className="timeline-step__actor">{t.actor}</div>
                        <div className="timeline-step__event">{t.event}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Unlocked Resources */}
                <div className="glass-card unlocked-resources">
                  <div className="form-label" style={{ marginBottom: '12px' }}>🔓 Now Accessible (Should NOT be)</div>
                  <div className="unlocked-list">
                    {breachResult.unlockedResources.map(r => (
                      <div key={r.id} className="unlocked-item">
                        <span style={{ color: 'var(--color-red)' }}>⚠️</span>
                        <span>{r.label}</span>
                        <code className="perm-tag perm-tag--danger" style={{ fontSize: '0.72rem', marginLeft: 'auto' }}>
                          {r.requiredPermission}
                        </code>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Prevention */}
                <div className="glass-card" style={{ padding: '24px' }}>
                  <div className="form-label" style={{ marginBottom: '12px' }}>🛡️ Prevention</div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {breachResult.prevention.map((p, i) => (
                      <li key={i} style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'flex', gap: '8px' }}>
                        <span style={{ color: 'var(--color-primary)', flexShrink: 0 }}>→</span> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
