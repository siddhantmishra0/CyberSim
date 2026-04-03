const router = require("express").Router();
const { pool } = require("../config/db");

// ── Role definitions ──────────────────────────────────────────────────────────
const ROLES = {
  admin: {
    label      : "Admin",
    color      : "#ff4d6d",
    icon       : "👑",
    permissions: ["view", "edit", "delete", "manage_users", "access_logs"],
    description: "Full system access. Can perform all operations including user management and data deletion.",
  },
  user: {
    label      : "User",
    color      : "#00d2ff",
    icon       : "👤",
    permissions: ["view", "edit"],
    description: "Standard authenticated user. Can view and modify their own data but cannot delete or manage others.",
  },
  guest: {
    label      : "Guest",
    color      : "#8899bb",
    icon       : "👥",
    permissions: ["view"],
    description: "Unauthenticated visitor. Read-only access to public resources only.",
  },
};

// ── Resource × Action matrix ──────────────────────────────────────────────────
const RESOURCES = [
  { id: "user_data",   label: "User Data",      requiredPermission: "view"         },
  { id: "reports",     label: "Reports",         requiredPermission: "edit"         },
  { id: "delete_data", label: "Delete Records",  requiredPermission: "delete"       },
  { id: "user_mgmt",   label: "Manage Users",    requiredPermission: "manage_users" },
  { id: "audit_log",   label: "Audit Logs",      requiredPermission: "access_logs"  },
];

/**
 * GET /api/simulate/rbac/roles
 * Returns all role definitions
 */
router.get("/rbac/roles", (req, res) => {
  res.json({ roles: ROLES, resources: RESOURCES });
});

/**
 * POST /api/simulate/rbac/check
 * Body: { role, action, resource }
 * Simulates an access control check
 */
router.post("/rbac/check", (req, res) => {
  const { role, resource } = req.body;

  if (!role || !resource) {
    return res.status(400).json({ error: "role and resource are required" });
  }
  if (!ROLES[role]) {
    return res.status(400).json({ error: `Unknown role: ${role}` });
  }

  const roleData     = ROLES[role];
  const resourceData = RESOURCES.find(r => r.id === resource);
  if (!resourceData) {
    return res.status(400).json({ error: `Unknown resource: ${resource}` });
  }

  const allowed = roleData.permissions.includes(resourceData.requiredPermission);

  pool.query(
    "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
    ["rbac", `role:${role},resource:${resource}`, allowed ? "allowed" : "denied"]
  ).catch(() => {});

  res.json({
    role        : role,
    roleLabel   : roleData.label,
    icon        : roleData.icon,
    resource    : resourceData.label,
    requiredPerm: resourceData.requiredPermission,
    hasPermission: allowed,
    allowed,
    verdict     : allowed
      ? `✅ Access GRANTED — ${roleData.label} has the "${resourceData.requiredPermission}" permission.`
      : `🚫 Access DENIED — ${roleData.label} lacks the "${resourceData.requiredPermission}" permission.`,
    rolePermissions: roleData.permissions,
    description    : roleData.description,
  });
});

/**
 * POST /api/simulate/rbac/breach
 * Simulates "what happens when Guest gets Admin access" privilege escalation
 * Body: { victimRole, attackerRole }
 */
router.post("/rbac/breach", (req, res) => {
  const { victimRole = "guest", attackerRole = "admin" } = req.body;

  if (!ROLES[victimRole] || !ROLES[attackerRole]) {
    return res.status(400).json({ error: "Invalid roles" });
  }

  const victim   = ROLES[victimRole];
  const attacker = ROLES[attackerRole];

  // What extra permissions are gained illegitimately
  const gainedPermissions = attacker.permissions.filter(
    p => !victim.permissions.includes(p)
  );

  // Resources now accessible that shouldn't be
  const unlockedResources = RESOURCES.filter(r =>
    gainedPermissions.includes(r.requiredPermission)
  );

  pool.query(
    "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
    ["rbac", `breach:${victimRole}→${attackerRole}`, "privilege_escalation"]
  ).catch(() => {});

  res.json({
    attack          : "Privilege Escalation",
    victimRole      : victimRole,
    escalatedTo     : attackerRole,
    originalPerms   : victim.permissions,
    gainedPerms     : gainedPermissions,
    unlockedResources,
    severity        : gainedPermissions.includes("delete") || gainedPermissions.includes("manage_users") ? "Critical" : "High",
    breachTimeline  : [
      { step: 1, actor: victim.icon,   event: `${victim.label} authenticates normally with limited permissions: [${victim.permissions.join(", ")}]` },
      { step: 2, actor: "⚡",           event: "Privilege escalation vulnerability exploited (e.g., IDOR, JWT manipulation, broken access control)" },
      { step: 3, actor: attacker.icon, event: `${victim.label} now has ${attacker.label} permissions: [${attacker.permissions.join(", ")}]` },
      { step: 4, actor: "💀",           event: `Attacker can now: ${unlockedResources.map(r => r.label).join(", ")}` },
    ],
    prevention: [
      "Enforce server-side access control on every request — never trust client-side role data",
      "Use principle of least privilege — grant minimum permissions needed",
      "Validate JWT/session tokens on every protected route",
      "Implement audit logging for all sensitive actions",
      "Use parameterized role checks with a centralized authorization middleware",
    ],
    cwe : "CWE-269 (Improper Privilege Management)",
    cvss: "9.1 (Critical)",
  });
});

module.exports = router;
