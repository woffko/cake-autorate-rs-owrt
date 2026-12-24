# Auto-Tune backend patch

This overlay builds upstream speedtest-go 1.7.10 with the source archive hash
pinned in the Makefile. Revision 2 adds a shared per-direction budget of eight
failed requests and a cancellable 50 ms delay between failed attempts. Requests
already in flight can complete after the threshold. Healthy transfers have no
added delay. The budget is a request-failure guard, not the user's traffic cap.

Both single-server and multi-server entry points return an error when the
budget is exhausted. A failed aggregate multi-server run is not a valid speed
measurement. Auto-Tune qualifies candidates separately. Parent cancellation
is propagated. HTTP errors, empty downloads and response read failures are
not accepted as healthy measurements. CLI fatal errors exit with status 1.

The patches include offline regressions using an in-memory HTTP transport;
they make no network connections. From a patched source tree, run:

```sh
go test -vet=off -race . ./speedtest -run '^TestCake' -count=5
```

The vet override is for unrelated upstream tests incompatible with Go 1.26's
nonconstant-format check. It does not disable the race detector or assertions.

Revision 3 adds opt-in `--route-dns-ipv4 <address>` for explicit routing. It
requires a canonical unicast IPv4 `--source`; invalid addresses fail before
discovery. DNS connects only to the selected server on TCP port 53, bound to
that source. The Go resolver is forced and the legacy `--dns-bind-source`
resolver is not installed in this mode. Without the new option, legacy DNS
behavior is unchanged. Routing marks, interface enforcement and traffic
accounting remain the native operation owner's responsibility.

`tools/audit-r6-backend-dns-source.py --attempt N` reconstructs the pinned
archive in a fresh temporary directory and runs the offline guard and DNS
validation tests with the race detector. This is source evidence only; it does
not prove live DNS routing or build/deploy an APK. Explicit operations require
the new option and must never retry with system DNS if an old backend rejects it.

Revision 5 builds only the `speedtest-go` CLI. The upstream example programs
(`multi`, `naive`, `packet_loss`) are no longer installed; they are not used by
CAKE Auto-Tune and took about 17 MiB of flash. apk extracts a whole package
before replacing files, so on a small root filesystem the old 25 MiB package
could not be upgraded at all.

Revision 6 gives the backend the TLS defaults of current Go and builds it as a
position-independent executable. The upstream module declares `go 1.19`, and the
Go toolchain then runs the program with the GODEBUG defaults of that release,
which is visible as `DefaultGODEBUG` in `go version -m /usr/bin/speedtest-go`.
Among them were 3DES cipher suites (`tls3des=1`), RSA key exchange without
forward secrecy (`tlsrsakex=1`), SHA-1 signatures in TLS 1.2 handshakes
(`tlssha1=1`), exported keying material without the extended master secret
(`tlsunsafeekm=1`), RSA keys below 1024 bits (`rsa1024min=0`) and certificates
with a negative serial number (`x509negativeserial=1`). Patch 130 adds
`cake_godebug.go` to the main package with a `//go:debug` line for each of them
that sets the modern value, and for `tls10server=0`, which only concerns TLS
servers (the backend runs none; it is set so that no legacy TLS default stays in
the build info). Certificate verification, TLS 1.2 as the lowest version and the
other defaults of `go 1.19` are unchanged. The patch includes offline tests
(handshakes over an in-memory pipe) that fail when a weak default comes back,
and the go command checks the directives at build time, so a later toolchain
that no longer knows one of these settings stops the build instead of ignoring
the line.

The recipe sets `PKG_ASLR_PIE_REGULAR:=1`, which makes `golang-package.mk` build
with `-buildmode pie` wherever Go supports it: every ABI except `mips_24kc` and
`mipsel_24kc`, where the build warns that PIE is not supported and the binary
stays an ordinary executable. `go version -m` shows `-buildmode=pie`, and the
ELF header says `DYN` instead of `EXEC` on the ABIs that got it.

Patch 140 (also revision 6) binds the packet loss analyzer to `--source`. When
no `--server` is given, upstream runs that analyzer against the server it
picked, with a TCP sampler that was never bound and a UDP sender whose binding
failed (it resolved the bare address as `host:port`). On a router with IPv6
both connected to the server over IPv6, which RFC 6724 prefers, or through
another uplink. The daemon accounts only for the backend's IPv4 flows on the
measured uplink and stops such a run (before the daemon split its refusal
counters, with `speedtest-accounting-flow-registration-failed`; now with
`speedtest-accounting-non-ipv4-traffic`); the Automatic Rating, which
lets the backend choose the server, failed that way on dual-stack routers. With
an IPv4 source both sockets now consider only the server's IPv4 addresses.
Offline tests check the binding and that the dialers refuse an IPv6 target.

Patch 150 (revision 7) bounds what a server can make the backend do. Redirects
follow at most 10 hops, stay on http and https, never move from https to http,
and go to a host other than the listed one only when it has a public address;
the resolved upload endpoint is reported as `resolved_upload_url`. The TCP
control connection reads lines through a 4 KiB buffer, with a deadline on every
command. This patch has no offline tests of its own; the package builds and the
Speed Test, Auto-Tune and Rating runs of the release acceptance check it.

Patch 160 (revision 8) lets the echo that runs beside a transfer stop at any
time. Upstream sends the stop on an unbuffered channel, so a stop after the echo
had already ended (no connection, an early error) blocked for the rest of the
process lifetime, and the daemon had to kill the backend on its timeout. The
Full daemon still accepts revision 7.

SDK integration must select this package instead of the stock feed package,
inside a disposable SDK only. Preserve the package name and executable path.
Verify the resulting speedtest-go APK version, binary hash and Full daemon
dependency separately. Passing these offline tests does not establish physical
throughput, server qualification or traffic-budget acceptance.

The Full daemon package requires `speedtest-go >= 1.7.10-r7`; Lite does not
depend on the calibration backend. An installed r1 must not satisfy a new Full
installation, neither may an r2 to r5 build, which has the legacy TLS defaults
and is not a PIE, nor r6, which follows redirects and reads control lines
without bounds. Supply the verified patched APK together with the Full package
and test the package-manager transaction before installation. The version floor
prevents the known r1 dependency from being silently reused; it is not a proof
that an arbitrary third-party package carrying a newer version has this patch.
Release provenance must still bind the backend APK to its reviewed source.
