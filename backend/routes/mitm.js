const router = require("express").Router();
const { pool } = require("../config/db");

/**
 * GET /api/simulate/mitm/scenario
 * Returns the base MITM scenario configuration
 */
router.get("/mitm/scenario", (req, res) => {
  res.json({
    actors: {
      client: { id: "client", label: "User (Alice)",  icon: "💻", color: "#00d2ff",  ip: "192.168.1.10" },
      hacker: { id: "hacker", label: "Hacker (MITM)", icon: "🕵️", color: "#ff4d6d",  ip: "192.168.1.99" },
      server: { id: "server", label: "Server",         icon: "🖥️", color: "#00ff88",  ip: "10.0.0.1"     },
    },
    attackTypes: [
      { id: "arp_spoof",   label: "ARP Spoofing",         difficulty: "Medium", icon: "📡" },
      { id: "ssl_strip",   label: "SSL Stripping",         difficulty: "High",   icon: "🔓" },
      { id: "dns_poison",  label: "DNS Poisoning",         difficulty: "High",   icon: "☠️" },
      { id: "wifi_evil",   label: "Evil Twin Wi-Fi",       difficulty: "Easy",   icon: "📶" },
    ],
  });
});

/**
 * POST /api/simulate/mitm/attack
 * Body: { attackType, message, encrypted: boolean }
 * Simulates MITM interception and optional message modification
 */
router.post("/mitm/attack", (req, res) => {
  const { attackType = "arp_spoof", message = "Transfer $500 to account 1234", encrypted = false } = req.body;

  if (!message.trim()) {
    return res.status(400).json({ error: "message is required" });
  }

  const intercepted  = interceptMessage(message, attackType, encrypted);
  const timeline     = buildTimeline(message, intercepted, attackType, encrypted);
  const info         = getAttackInfo(attackType);

  pool.query(
    "INSERT INTO simulation_logs (simulation_type, input_data, result) VALUES (?, ?, ?)",
    ["mitm", `type:${attackType},encrypted:${encrypted}`, intercepted.modified ? "message_modified" : "intercepted_only"]
  ).catch(() => {});

  res.json({
    attackType,
    encrypted,
    originalMessage  : message,
    interceptedBy    : "Hacker (MITM)",
    modifiedMessage  : intercepted.modified ? intercepted.text : null,
    wasModified      : intercepted.modified,
    detectedByServer : encrypted,
    timeline,
    attackInfo       : info,
    prevention       : getPreventionInfo(attackType, encrypted),
  });
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function interceptMessage(message, type, encrypted) {
  if (encrypted) {
    return { modified: false, text: message, note: "Hacker sees encrypted gibberish — cannot read or modify." };
  }

  const modifications = {
    arp_spoof  : (m) => m.replace(/\$\d+/, "$9999").replace(/account \d+/, "account 9999"),
    ssl_strip  : (m) => m + " [credentials captured]",
    dns_poison : (m) => m + " [redirected to fake login page]",
    wifi_evil  : (m) => m.replace(/[A-Z]/g, (c) => c.toLowerCase()).replace("transfer", "TRANSFER TO HACKER"),
  };

  const fn = modifications[type];
  if (!fn) return { modified: false, text: message };

  const modified = fn(message);
  return { modified: modified !== message, text: modified };
}

function buildTimeline(original, intercepted, type, encrypted) {
  const steps = [
    {
      step  : 1,
      from  : "client",
      to    : "hacker",
      actor : "💻→🕵️",
      event : `Alice sends message: "${original}"`,
      detail: encrypted
        ? "Message is TLS-encrypted — hacker intercepts but sees only ciphertext."
        : `Hacker intercepts plain text message over ${type === "wifi_evil" ? "rogue Wi-Fi" : type === "dns_poison" ? "poisoned DNS" : "ARP-spoofed network"}.`,
      status: encrypted ? "intercepted_safe" : "intercepted",
    },
    {
      step  : 2,
      from  : "hacker",
      to    : "hacker",
      actor : "🕵️",
      event : encrypted
        ? "Hacker attempts to read message…"
        : `Hacker modifies message to: "${intercepted.text}"`,
      detail: encrypted
        ? "Cannot decrypt without the TLS session key. Message integrity is protected by HMAC."
        : "Hacker alters the message content before forwarding it.",
      status: encrypted ? "blocked" : "modified",
    },
    {
      step  : 3,
      from  : "hacker",
      to    : "server",
      actor : "🕵️→🖥️",
      event : encrypted
        ? "Hacker forwards encrypted message (unchanged)"
        : `Server receives tampered message: "${intercepted.text}"`,
      detail: encrypted
        ? "Server's TLS layer verifies the message signature — it matches. No breach."
        : "Server trusts the message without knowing it was altered.",
      status: encrypted ? "safe" : "breached",
    },
    {
      step  : 4,
      from  : "server",
      to    : "client",
      actor : "🖥️→💻",
      event : encrypted
        ? "✅ Transaction processed correctly"
        : `❌ Server executes tampered instruction: "${intercepted.text}"`,
      detail: encrypted
        ? "Encryption + message authentication prevented the attack."
        : "Alice's original intent was completely subverted.",
      status: encrypted ? "success" : "damage",
    },
  ];
  return steps;
}

function getAttackInfo(type) {
  const info = {
    arp_spoof: {
      name       : "ARP Spoofing",
      description: "Hacker sends fake ARP (Address Resolution Protocol) messages to associate their MAC address with the victim's IP. All traffic meant for the victim is redirected through the attacker's machine.",
      realWorld  : "Used on local networks (LAN). Common in coffee shops, hotels, corporate environments.",
      detection  : "ARP monitoring tools, Dynamic ARP Inspection (DAI) on managed switches.",
    },
    ssl_strip: {
      name       : "SSL Stripping",
      description: "Attacker downgrades an HTTPS connection to HTTP by intercepting the redirect. Victim's browser thinks it's on HTTP while hacker relays to the real HTTPS server, reading all traffic in plain text.",
      realWorld  : "Effective against sites that don't use HSTS (HTTP Strict Transport Security).",
      detection  : "HSTS headers, browser padlock checks, Certificate Transparency logs.",
    },
    dns_poison: {
      name       : "DNS Poisoning (Cache Poisoning)",
      description: "Attacker injects malicious DNS records into a resolver's cache. When the victim looks up 'bank.com', the poisoned cache returns the hacker's IP instead of the real server.",
      realWorld  : "Used to redirect users to fake websites that harvest credentials.",
      detection  : "DNSSEC (DNS Security Extensions), DoH (DNS over HTTPS).",
    },
    wifi_evil: {
      name       : "Evil Twin Wi-Fi",
      description: "Attacker sets up a rogue Wi-Fi access point with the same SSID (name) as a legitimate network. Victim's device connects automatically and all traffic passes through the attacker.",
      realWorld  : "Extremely common in airports, hotels, cafes. Trivial to set up with a phone or laptop.",
      detection  : "VPN usage, certificate pinning, avoiding auto-connect to open Wi-Fi.",
    },
  };
  return info[type] || info.arp_spoof;
}

function getPreventionInfo(type, encrypted) {
  const base = [
    "Always use HTTPS — never submit data on HTTP sites",
    "Use a VPN on public Wi-Fi networks",
    "Enable certificate pinning in mobile/desktop apps",
    "Use HSTS (HTTP Strict Transport Security) on your servers",
    "Verify SSL certificates before entering sensitive information",
  ];

  const specific = {
    arp_spoof  : ["Enable Dynamic ARP Inspection (DAI) on network switches", "Use static ARP entries for critical hosts"],
    ssl_strip  : ["Deploy HSTS with long max-age", "Add your domain to the HSTS preload list (hstspreload.org)"],
    dns_poison : ["Enable DNSSEC on your domain", "Use DNS over HTTPS (DoH) or DNS over TLS (DoT)"],
    wifi_evil  : ["Never auto-connect to open Wi-Fi", "Always use a trusted VPN when on public networks"],
  };

  return {
    general : base,
    specific: specific[type] || [],
    keyTakeaway: encrypted
      ? "✅ Encryption was your best defense here — the attack was completely neutralized."
      : "⚠️ This attack succeeded because the message was unencrypted. End-to-end encryption would have prevented it.",
  };
}

module.exports = router;
