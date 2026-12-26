/**
 * Tunnel device localhost:3333 → this PC's selorg-service.
 * Required for physical phones (USB or wireless ADB) so Send OTP does not
 * depend on Windows firewall allowing LAN:3333.
 */
const { execSync } = require('child_process');

function deviceIds() {
  try {
    const out = execSync('adb devices', { encoding: 'utf8' });
    return out
      .split(/\r?\n/)
      .slice(1)
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('*') && line.endsWith('device'))
      .map(line => line.split(/\s+/)[0]);
  } catch {
    return [];
  }
}

const apiPort = process.argv.includes('--sodakku') || String(process.env.APP_BRAND || '').trim().toLowerCase() === 'sodakku' || String(process.env.SELORG_API_PORT || '') === '3334'
  ? '3334'
  : '3333';

for (const id of deviceIds()) {
  for (const port of [apiPort, '8083']) {
    try {
      execSync(`adb -s "${id}" reverse tcp:${port} tcp:${port}`, { stdio: 'inherit' });
    } catch {
      // Device may have disconnected; keep going.
    }
  }
}
