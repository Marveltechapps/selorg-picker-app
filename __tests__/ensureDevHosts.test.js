const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

describe('ensure-dev-hosts fresh setup', () => {
  it('package.json runs ensure-dev-hosts on postinstall, pretest, pretypecheck, prestart', () => {
    const pkg = require('../package.json');
    expect(pkg.scripts.postinstall).toContain('ensure-dev-hosts.js');
    expect(pkg.scripts.pretest).toContain('ensure-dev-hosts.js');
    expect(pkg.scripts.pretypecheck).toContain('ensure-dev-hosts.js');
    expect(pkg.scripts.prestart).toContain('ensure-dev-hosts.js');
  });

  it('postinstall runs ensure-dev-hosts before patch-package', () => {
    const pkg = require('../package.json');
    const postinstall = pkg.scripts.postinstall;
    const hostsIdx = postinstall.indexOf('ensure-dev-hosts.js');
    const patchIdx = postinstall.indexOf('patch-package');
    expect(hostsIdx).toBeGreaterThanOrEqual(0);
    expect(patchIdx).toBeGreaterThanOrEqual(0);
    expect(hostsIdx).toBeLessThan(patchIdx);
    expect(postinstall).toBe('node scripts/ensure-dev-hosts.js && patch-package');
  });

  it('generates missing local file without deleting existing content', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'selorg-picker-hosts-'));
    const constants = path.join(tmp, 'src', 'constants');
    fs.mkdirSync(constants, { recursive: true });
    fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });

    const scriptSrc = fs.readFileSync(require.resolve('../scripts/ensure-dev-hosts.js'), 'utf8');
    fs.writeFileSync(path.join(tmp, 'scripts', 'ensure-dev-hosts.js'), scriptSrc);

    const localPath = path.join(constants, 'devHosts.local.ts');
    expect(fs.existsSync(localPath)).toBe(false);

    execFileSync('node', [path.join(tmp, 'scripts', 'ensure-dev-hosts.js')], { cwd: tmp });
    expect(fs.existsSync(localPath)).toBe(true);
    expect(fs.readFileSync(localPath, 'utf8')).toContain('DEV_LAN_HOSTS_LOCAL');

    const custom = '// keep me\nexport const DEV_LAN_HOSTS_LOCAL: string[] = ["10.0.0.5"];\n';
    fs.writeFileSync(localPath, custom);
    execFileSync('node', [path.join(tmp, 'scripts', 'ensure-dev-hosts.js')], { cwd: tmp });
    expect(fs.readFileSync(localPath, 'utf8')).toBe(custom);

    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
