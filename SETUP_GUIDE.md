# Quick setup guide

Install the packages first as described in [Install](README.md#install)
(the Full pair also needs this project's `speedtest-go` APK).

Fresh installations intentionally create no autorate instance and no managed
SQM queue. Open **Network → CAKE Autorate SQM → Settings** and create the first
instance only after identifying the intended uplink.

This guide describes the Full pair unless stated otherwise. Lite contains only
manual Settings and Status: create the instance with explicit rates, then use
ordinary **Create** and **Save & Apply**. Lite has no Speed Test, Get Rating,
Full Auto-Tune, scheduler, graph history, traffic classifier or native Review
Apply surface; the manual controller, routing, managed directional SQM,
latency probes and adaptive ceiling remain available.

## Recommended first setup

1. Select **Create instance** and give the link a descriptive name such as
   `wan_sqm` or `wanb_sqm`.
2. Choose the target path shown by LuCI, for example
   `wan — pppoe-wan — eth2`. For a normal single-WAN router use **Main routing
   table**. On nftables mwan3 select the member that resolves to this same L3
   device.
3. Choose **Full Auto-Tune**, then choose calibration strategy and operating
   profile. Variable Link opens an additional access/capacity mini-wizard:

   - **Calibration strategy:** **Shaped only** is the recommended low-disruption
     start; **Full raw capacity** temporarily bypasses only the selected managed
     CAKE direction and can transfer several GiB on a fast link; **Reuse trusted
     bounds** avoids a new raw sweep only while route-bound evidence remains
     valid. Reuse is available only after a completed calibration has stored
     positive download and upload P50 references for that instance. Until then
     the choice is disabled with an explanation; an imported stale reuse choice
     safely falls back to Shaped only.
   - **Operating profile:**

     - **Best overall** is recommended for most links. It finds the fastest safe
     candidate that still proves A while retaining at least 80% of
     observed-low capacity. If A is unattainable, Review can show a balanced
     manual fallback.
     - **Gaming** finds the fastest safe A+ candidate with a 70% throughput floor
     and configures CAKE
     `diffserv4`. The optional native Traffic priorities page can mark selected
     outbound game/interactive traffic without installing qosify or eBPF.
     Trusted WAN-ingress DSCP is still preserved, so use this profile only
     when downstream markings are acceptable. Enabling native rules resets
     upload DSCP to CS0 before applying the selected built-in/custom rules.
     For a deliberately time-limited latency-critical session, its
     **Extreme A+ search** checkbox may test a wide link below 70%, down to 25%
     on a 500+ Mbit/s direction. It keeps only measured A+ points, never runs
     from the scheduler, and any result below 70% requires explicit manual
     review. It is not recommended as a permanent household configuration.
     - **Variable link** is intended for 4G/5G, satellite and other changing
     links. Its mini-wizard shows the detected access medium and confidence,
     but deliberately treats PPPoE/DHCP/Ethernet as inconclusive. Select
     cellular, LEO/GEO satellite, fixed wireless/WISP, shared wired, or unknown
     when Auto cannot prove it. Cellular/LEO explores to 35%, GEO/fixed
     wireless to 40%, and shared/unknown to 50% only to locate the point at
     which further CAKE reduction stops improving loaded latency. The runtime
     minimum is written only from an actually tested point; noisy or
     uncontrolled curves remain diagnostic-only.
     - **Fair** maximizes safe throughput with a 90% observed-low-capacity
     objective. C is a soft goal: among candidates within 1.5% of
     the fastest result, lower loaded delay wins. This favors sustained large
     downloads/uploads over the strictest latency.

   - **Variable Link runtime capacity learning:**

     - **Validated ceiling only** never raises the exact tested ceiling and is
       the automatic default when access detection is inconclusive.
     - **Bounded learning from real traffic** probes upward only during real
       sustained load with clean transport latency and useful throughput gain.
     - **Bounded + scheduled active calibration** additionally reruns the
       traffic-generating calibration in its maintenance window. Configure the
       daily/monthly byte budgets first.
     - **Explicit service hard caps** require both directions. Those caps may
       tighten the measured raw limit but never expand it.

   Existing instances without a saved profile default to Best overall.
4. Stop large downloads and uploads first. The strict run measures idle ICMP
   across three independent reflector families, persistent transport latency,
   one bidirectional control plus repeated direction-only capacity controls,
   and a bounded per-direction shaped search. Choose **Total test traffic**
   (Unlimited, a preset or your own total) and **Retries after a server
   failure** (default 2). If a server keeps failing after its retries, that
   direction moves to another server from the comparison and the measurements
   restart there. Retries and server switches repeat measurements, so traffic
   use is bounded by the selected job budget, not by a fixed transfer count.
   Forwarded client traffic is accounted separately during every heavy phase.
5. If background traffic blocks calibration, prefer **Retry when quiet**. The
   explicit **Continue conservatively** action applies to that run only: it
   subtracts measured background with an extra margin, never raises confirmed
   maxima or adaptive caps, and lowers confidence in every affected direction.
   If all hard route, measurement, SQM-ownership, latency/loss, realization and
   restoration gates still pass, Review may offer the exact measured proposal
   for explicit manual acceptance of every listed deviation. Otherwise it stays
   diagnostic-only. Conservative evidence is never consumed by scheduled
   Auto-Apply.
6. Review the selected profile, proposed min/base/max rates, absolute
   adaptive-ceiling caps, link-layer overhead, latency thresholds, validation
   gates, exact CAKE class policy, and warnings. Each Review card is an exact
   tested topology. When it lists trade-offs, one **I accept all listed
   trade-offs** checkbox confirms the complete displayed code set; individual
   warnings cannot be hidden. For Full Auto-Tune select the card and press
   **Apply selected option**. The native Apply lifecycle returns a durable
   receipt, releases its transaction lock, verifies the exact resulting
   controller/services/qdiscs through state-driven readiness, and reloads
   authoritative UCI and Settings automatically—there is no fixed completion
   sleep and no second Reload or Save & Apply step. If the response is
   interrupted, reopen the same instance and let the receipt reconcile instead
   of starting another Apply. Only the manual
   non-Auto-Tune creation path uses ordinary **Create** followed by
   **Save & Apply**.
7. On **Status**, confirm that the uplink becomes `ACTIVE`, the controller is
   `RUNNING`, the mandatory **Services** column is `HEALTHY`, both CAKE rates
   are non-zero, and Quality reaches `BASELINE READY`. Expand the Services
   hover text if any daemon, queue, IFB, redirect, traffic rule, operation, or
   apply transaction is degraded. Use **Get rating** while the link is
   otherwise quiet to obtain a complete download/upload grade.
   Automatic mode generates its own route-bound DL/UL load. Guided client
   capture waits for sequential traffic from a LAN client. The dialog first
   verifies whether that exact instance already has a Rating job; another tab
   reconnects to it and keeps Start disabled. Do not press Start repeatedly.
   A completed Automatic run and a following Guided run intentionally use
   different job/worker identities, while closing before a Start receipt still
   cancels the exact admitted job when its receipt arrives.
8. Enable **Graphs** only if RAM history is useful. Samples stay in `/var/run`
   and disappear on service stop or reboot. Start with the automatic memory
   budget and a 10-second interval.

For manual one-sided shaping, open **Edit → SQM setup → CAKE directions**.
**Upload only** removes the download/ingress CAKE and IFB; **Download only**
removes upload/egress CAKE; **Both** restores the normal bidirectional topology.
The unshaped direction has no local bufferbloat protection. This selector is
different from **Adjust DL/UL**, which can leave CAKE present at a fixed rate
while preventing autorate from changing that direction. Selecting a one-sided
mode clears Adjust for the absent direction; restoring CAKE later deliberately
does not overwrite that separate manual choice.

For scale, one anonymized cellular Full raw run reached roughly 403/46 Mbit/s.
A 2 GiB hard allowance stopped it safely after the first shaped point, restored
SQM and left UCI untouched; completing the whole Variable-link frontier at that
speed may need about 4.5-6 GiB. Choose the budget before starting or use Shaped
only. A high CPU value is a warning for router capacity, not an Auto-Tune
blocker by itself.

## Existing instances

Each Settings row keeps the instance-scoped actions together in this order:
**Traffic priorities**, **Re-run Auto-Tune**, **Edit**, and **Delete**. Use
**Re-run Auto-Tune** immediately before editing rates inferred from a new
calibration. It opens the calibration page with the instance interface,
route/member, backend, queue, current limits and saved profile prefilled. The
current configuration remains active until an eligible Review result is
explicitly staged and saved. Changing profile affects the complete proposal
and SQM policy, not just the grade label. Re-run preserves the instance's
explicit Adaptive Ceiling enabled/disabled choice; changing it requires the
corresponding Review control.

## Reading Auto-Tune diagnostics

The Review/diagnostics page keeps three throughput percentages separate for
download and upload:

| Field | Meaning |
|---|---|
| Candidate realization | Achieved throughput divided by the temporary CAKE candidate; 80–110% is a hard proof that CAKE actually controlled the tested path, and a repeated low value causes a lower candidate retest |
| Capacity retention | Achieved throughput divided by unshaped observed-low capacity; 70/80/90% is the profile Auto-Apply objective and 50% is a historical-throughput trust boundary that forces manual review |
| Candidate capacity | Temporary CAKE candidate divided by observed-low capacity; this shows how conservative the candidate is |

Latency is shown as loaded p95 minus idle p95 for both ICMP and native
transport. The page also reports loss, aggregate and busiest-core CPU, softirq,
CAKE counters, forwarded background for each phase, every pass/fail gate and
the complete ordered candidate history. Current diagnostics include mean/p95 CPU, sample count,
samples and longest run above the limit, and softirq p95 so an isolated peak
can be distinguished from sustained saturation. Current LuCI displays threshold
crossings as advisory `WARN` evidence; CPU by itself does not reject or lower a
candidate. `test`, `complete`,
`fallback`, and `inconclusive` are typed optimizer outcomes, not generic error
text.

The search can repeat an unreliable candidate, test the observed-low upper
bound, and bisect the measured quality boundary. It never silently lowers a
profile's 70/80/90% Auto-Apply objective. A clean shortfall, including one
below the common 50% historical trust boundary, can be offered only for
explicit manual review. Failed or incomplete runs remain diagnostics. A
conservative/contaminated run is applicable only when it still yields a
complete hard-safe exact proposal and the operator explicitly acknowledges all
deviations; otherwise it cannot replace the current UCI configuration. A safe
result below the Gaming or Best overall target is explicitly manual-only and
scheduled Auto-Apply cannot consume it.

When repeated tests remain below the 50% historical trust boundary, Review
identifies the result as unusually far from the earlier raw capacity. CPU and
throughput evidence remain separate warnings and neither is named as a datapath
failure without profiling. Clean latency/loss/route evidence may still be
reviewed manually; the result can never Auto-Apply.

Fair is the common cellular-friendly case: if measurement integrity, route,
background, latency and loss checks pass but the 90% objective or historical
throughput trust boundary does not, Review offers the best clean shaped
candidate as a manual choice.
For an existing managed instance it may additionally offer **Disable autorate
and SQM** after a clean simultaneous bidirectional no-SQM control proves that
choice. A complete raw control can also become a manual no-SQM fallback when
the shaped frontier has no applicable candidate; that path does not pretend
that missing shaped evidence passed. For explicitly selected mobile/wireless
access, a verified upload-shaped/download-bypassed control may appear as a
separate manual option. These choices are never preselected, list their exact
acknowledgements, and cannot be consumed by Scheduled Auto-Apply. **Keep
current settings** writes nothing.

Inside **Edit**, **Autorate setup** is split into focused groups:

- **Connection & routing** selects the managed interface and the main or mwan3
  path.
- **Rate limits** contains the minimum, base and maximum rates used by the fast
  controller.
- **Adaptive ceiling** contains the optional growth state machine and its
  absolute caps.
- **Latency probes** configures ICMP reflectors and probe timing.
- **Quality & rating** configures native transport measurement and the detected
  connection grade.
- **Controller** contains the response thresholds and timing of the autorate
  controller itself.

These are navigation groups, not separate configurations. Values in groups
that are not currently visible are still validated and saved with the same UCI
instance. Use **Advanced** only for compatibility and low-level options that do
not belong to the normal setup workflow.

## Profile traffic rules

Open **Settings**, find the intended instance, and select its **Traffic
priorities** action after the instance has a validated profile and managed
SQM. The page is intentionally bound to that row; it never shows or edits
another WAN's rules.

1. Enable **Outbound rules** for the intended instance. This is an explicit
   opt-in and does not enable or disable Autorate/SQM.
2. Choose exactly one policy: **Automatic** follows the current Auto-Tune
   profile; **Gaming**, **Best overall**, or **Fair** pins that policy;
   **Custom** uses only its editable rules. Hover, focus, or select a profile
   to inspect the exact built-in matches and DSCP values.
3. To change a built-in policy, use **Customize this preset**. LuCI stages an
   editable Custom copy and waits for the normal **Save & Apply** transaction;
   it never overwrites an existing Custom group automatically.
4. Add a named preset or explicit protocol/ports/address rule. Select Voice
   (CS5), Interactive (AF41), Best effort (CS0), or Background (CS1).
5. Use the Order field when rules overlap. Built-ins run first and later custom
   rules override earlier matches.
6. Save & Apply, then confirm `Rules ACTIVE` in the Status Services column and
   verify that **Uplink / state** names both the Auto-Tune profile and the
   resolved traffic-priority profile.

These rules do not integrate with qosify and do not own CAKE. They operate only
in the private `inet cake_autorate_dscp` nftables table and affect packets
leaving the selected uplink before upload CAKE. Download packets have already
entered the SQM IFB before those hooks, so Best overall and Fair intentionally
keep download classification best-effort. Full details and a UCI example are
in [Profile traffic priorities](TRAFFIC_PRIORITIES.md).

The documentation includes anonymized
[desktop](docs/screenshots/traffic-priorities-desktop.png),
[mobile](docs/screenshots/traffic-priorities-mobile.png), and
[Custom editing](docs/screenshots/traffic-priorities-custom.png) examples from
the test VM.

## Multi-WAN rules

- One autorate instance owns one uplink and one CAKE/IFB pair.
- Never point two enabled instances at the same L3 device or SQM queue.
- Each mwan3 member has its own latency baseline, rating, throughput reference,
  adaptive ceiling, profile traffic rules and Auto-Tune schedule.
- An offline or mismatched member is not a valid calibration route. An online
  standby member may be calibrated through its explicitly selected forced
  `mwan3` member route; route identity must remain stable for the full run.

For the algorithms and safety invariants see [Controller
mathematics](ALGORITHM_MATH.md), [Full Auto-Tune](AUTOTUNE.md), and
[Multi-WAN routing](MULTIWAN.md). Repeatable checks and anonymized observations
are in [Testing](TESTING.md) and the [testing archive](TESTING_ARCHIVE.md).

## banIP and the ping limit

banIP limits incoming ICMP on the WAN devices to 25 packets per second by
default (`ban_icmplimit`). The limit covers the whole router, not one uplink or
one program, and packets above it are dropped before the firewall rules run.

With the default six pingers and a 0.3 s interval, one autorate instance sends
about 20 pings per second. One instance fits under the limit. Two instances do
not: part of the replies is dropped, which looks like packet loss or stalls on a
healthy link. The mwan3 tracking pings share the same limit, so mwan3 can also
mark a working uplink offline.

Raise the limit when banIP runs beside two or more instances:

```sh
uci set banip.global.ban_icmplimit='100'
uci commit banip
/etc/init.d/banip restart
```

- Allow at least 20 packets per second for each instance and leave room for the
  mwan3 trackers. `0` switches the ICMP limit off.
- `/etc/init.d/banip reload` does not apply a new limit, because it keeps the
  existing base chain. A restart does, but it also removes the blocklists until
  they are loaded again, which took about two minutes on a test router.
- To see whether the limit drops packets, read the counter twice while the
  instances are running. It must not grow steadily:

```sh
nft list counter inet banIP cnt_icmpflood
```

## Checking CPU overhead

The CPU column in Status is the total router utilization, so forwarded traffic,
PPPoE, CAKE and network softirq work are intentionally included. To distinguish
that data-plane load from the control application, run:

```sh
/usr/sbin/cake-autorated --cpu-profile 30
```

The report shows router busy/softirq percentages and each autorate daemon and
pinger both as a percentage of one logical CPU and of the router's total
logical-CPU capacity. The native profiler is read-only, samples for 5–300
seconds with an event-driven monotonic timer, and does not enable logging or
write to flash.

### Packet Steering and the RPS warning

Auto-Tune diagnostics show the resolved physical ingress device, RX queue
count and Linux `rps_cpus` masks. If several RX queues all carry the same
single-CPU mask, download may saturate one softirq path while total router CPU
still appears moderate.

OpenWrt's **Network → Interfaces → Global network options → Packet Steering**
controls this mechanism. Ordinary **Enabled** lets OpenWrt choose CPU placement;
**Enabled (all CPUs)** asks it to use every CPU. The separate **Steering flows
(RPS)** value is for directing locally terminated service flows and does not
spread ordinary forwarded client traffic.

CAKE Autorate reports this state but never changes it. Do not copy hexadecimal
masks from another router: core count, hardware RSS, IRQ/NAPI placement, XPS,
cache topology and driver behavior differ. If Auto-Tune reports a repeatable
compute ceiling plus the single-CPU warning, compare the OpenWrt modes with a
short reversible test, confirm rates/latency/packet loss, and retain the change
only when the same router improves. A route/address change invalidates the
calibration regardless of steering mode.

## Sending telemetry to a broker over TLS

The MQTT publisher can encrypt its connection to the broker; see
[Optional MQTT publisher](USER_GUIDE.md#optional-mqtt-publisher) for the
options. A broker whose certificate comes from a public authority needs no
further steps. This section is for a broker on your own network, such as
Mosquitto, whose certificate you issue yourself. Do the first two steps on a
trusted computer, not on the router.

### 1. Issue the certificates

Create a private certificate authority once, and a server certificate for the
broker. The server certificate must list, as a subject alternative name, the
exact name or address that the router will use in **MQTT host**.

```sh
openssl req -x509 -newkey rsa:3072 -sha256 -days 3650 -nodes \
    -keyout mqtt-ca.key -out mqtt-ca.crt -subj "/CN=Home MQTT CA" \
    -addext "basicConstraints=critical,CA:TRUE" \
    -addext "keyUsage=critical,keyCertSign,cRLSign"

openssl req -newkey rsa:3072 -sha256 -nodes \
    -keyout broker.key -out broker.csr -subj "/CN=broker.lan"
printf 'subjectAltName=DNS:broker.lan,IP:192.168.1.10\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n' > broker.ext
openssl x509 -req -in broker.csr -CA mqtt-ca.crt -CAkey mqtt-ca.key \
    -CAcreateserial -days 825 -sha256 -extfile broker.ext -out broker.crt
```

Keep `mqtt-ca.key` and `broker.key` private. Only `mqtt-ca.crt` goes to the
router.

### 2. Configure the broker

For Mosquitto, add a TLS listener to its configuration and point it at the
broker certificate and key:

```text
listener 8883
cafile /etc/mosquitto/certs/mqtt-ca.crt
certfile /etc/mosquitto/certs/broker.crt
keyfile /etc/mosquitto/certs/broker.key
```

Keep the user name and password settings you already use. Do not set
`require_certificate true`: the publisher does not present a client
certificate.

### 3. Give the router the CA certificate

```sh
scp mqtt-ca.crt root@router:/etc/ssl/mqtt-ca.pem
ssh root@router 'chown root:root /etc/ssl/mqtt-ca.pem; chmod 644 /etc/ssl/mqtt-ca.pem'
```

In LuCI, on the Monitoring tab of the instance (with **Show expert options**
on), set **MQTT host** to the name in the certificate (`broker.lan`), turn
**MQTT TLS** on, leave **MQTT port** empty (8883) or set it to the listener
port, and set **MQTT CA file** to `/etc/ssl/mqtt-ca.pem`. Save and apply, then
press **Check MQTT**: it opens a TLS session with the broker and tells whether
the certificate is accepted. With UCI:

```sh
uci set cake-autorate.wan.mqtt_host='broker.lan'
uci set cake-autorate.wan.mqtt_tls='1'
uci set cake-autorate.wan.mqtt_tls_ca_file='/etc/ssl/mqtt-ca.pem'
uci commit cake-autorate
/etc/init.d/cake-autorate restart
```

The publisher reads the CA file when it starts. After replacing the file, or
after the broker certificate changes, the publisher picks it up on its next
start; restart the service to do that at once.

### A single self-signed certificate

If you prefer no certificate authority, create one self-signed certificate for
the broker and use it as the router's CA file. It must not be marked as a CA:
the TLS library refuses a CA certificate as a server's own certificate, even
when it is trusted, and the log shows `CaUsedAsEndEntity`. OpenSSL marks the
certificate as a CA by default, so ask for the opposite:

```sh
openssl req -x509 -newkey rsa:3072 -sha256 -days 825 -nodes \
    -keyout broker.key -out broker.crt -subj "/CN=broker.lan" \
    -addext "subjectAltName=DNS:broker.lan,IP:192.168.1.10" \
    -addext "basicConstraints=critical,CA:FALSE"
```

Use `broker.crt` as the broker's `certfile` and copy the same file to the router
as `/etc/ssl/mqtt-ca.pem`. The router has to be given a new copy whenever the
certificate is renewed.

### The router's clock

The certificate's dates are checked against the router's clock. After a restart
the clock can be behind until NTP has synchronised, and a certificate issued
today then looks "not yet valid" for a short while. The publisher logs
`certificate not valid yet` with both times, keeps trying and connects by itself
once the time is right.
