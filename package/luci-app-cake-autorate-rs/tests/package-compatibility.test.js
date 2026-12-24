'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const packages = path.resolve(__dirname, '../..');
const native = fs.readFileSync(path.join(packages, 'cake-autorate-rs/Makefile'), 'utf8');
const version = /^PKG_VERSION:=(\S+)$/m.exec(native)[1];
const revision = /^PKG_RELEASE:=(\d+)$/m.exec(native)[1];
const full = /define Package\/cake-autorate-rs\n([\s\S]*?)\nendef/.exec(native)[1];
const lite = /define Package\/cake-autorate-rs-lite\n([\s\S]*?)\nendef/.exec(native)[1];
const defaults = /define Package\/cake-autorate-rs\/Default\n([\s\S]*?)\nendef/.exec(native)[1];
assert.match(full, /DEPENDS\+=.*\+speedtest-go(?:\s|$)/m);
assert.match(full, /^\s+EXTRA_DEPENDS:=speedtest-go \(>=1\.7\.10-r7\)$/m,
	'Full must reject the unbounded-request r1 backend, the backends with legacy TLS defaults and the ones with unbounded redirects and control lines');
assert.doesNotMatch(lite + defaults, /speedtest-go/,
	'Lite must not acquire the Full calibration backend dependency');
const backend = fs.readFileSync(path.join(packages, 'speedtest-go/Makefile'), 'utf8');
assert.match(backend, /^PKG_VERSION:=1\.7\.10$/m);
assert.match(backend, /^PKG_RELEASE:=8$/m);
assert.match(backend, /^PKG_ASLR_PIE_REGULAR:=1$/m, 'the backend must be a PIE where Go supports it');
assert.match(backend, /^GO_PKG_BUILD_PKG:=\$\(GO_PKG\)$/m,
	'the backend must ship only the speedtest-go CLI, not the upstream examples');
assert.ok(fs.existsSync(path.join(packages, 'speedtest-go/patches/120-upload-redirect-resolution.patch')));
assert.ok(fs.existsSync(path.join(packages, 'speedtest-go/patches/110-explicit-route-dns.patch')));
const tls = fs.readFileSync(path.join(packages, 'speedtest-go/patches/130-modern-tls-defaults.patch'), 'utf8');
for (const setting of ['tls3des=0', 'tlsrsakex=0', 'tlssha1=0', 'tlsunsafeekm=0', 'rsa1024min=1',
	'x509negativeserial=0', 'tls10server=0'])
	assert.ok(tls.includes('\n+//go:debug ' + setting + '\n'), 'the backend must set ' + setting);
assert.ok(fs.existsSync(path.join(packages, 'speedtest-go/patches/100-bounded-request-failures.patch')));
assert.ok(fs.existsSync(path.join(packages, 'speedtest-go/patches/150-bounded-redirects-and-control-lines.patch')));
assert.match(fs.readFileSync(path.join(packages, 'speedtest-go/patches/160-buffered-echo-stop.patch'), 'utf8'),
	/^\+\t\tstopEcho: make\(chan bool, 1\),$/m, 'stopping an echo that has already ended must not block');
const loss = fs.readFileSync(path.join(packages, 'speedtest-go/patches/140-loss-analyzer-source.patch'), 'utf8');
assert.match(loss, /^\+\ttcpSource, udpSource := lossSourceAddrs\(options.SourceInterface\)$/m,
	'patch 140 must derive the loss analyzer binding from --source');
assert.match(loss, /^\+\t\t\tLocalAddr: tcpSource,$/m, 'the loss analyzer TCP sampler must be bound to --source');
assert.match(loss, /^\+\t\t\tLocalAddr: udpSource,$/m, 'the loss analyzer UDP sender must be bound to --source');
for (const [ui, daemon] of [
	['luci-app-cake-autorate-rs', 'cake-autorate-rs-full'],
	['luci-app-cake-autorate-rs-lite', 'cake-autorate-rs-lite'],
]) {
	const makefile = fs.readFileSync(path.join(packages, ui, 'Makefile'), 'utf8');
	assert.ok(makefile.includes('EXTRA_DEPENDS:=' + daemon + ' (>=' + version + '-r' + revision + ')'),
		ui + ' must require the matching native protocol revision');
	assert.match(makefile, /^PKG_RELEASE:=\d+$/m);
}
console.log('Full/Lite package protocol dependencies passed');
