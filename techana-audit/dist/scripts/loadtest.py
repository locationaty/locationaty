#!/usr/bin/env python3
"""Techana API test harness v1.1 (stdlib only, Python 3.9+). READ-ONLY BY DESIGN.
Scenarios:
  functional    one request per endpoint (valid / invalid / unauthorized variants)
  baseline      N sequential requests per load-eligible endpoint, 1 virtual user (anonymous role)
  concurrency   V virtual users for D seconds over the anonymous read-only endpoint set
  journey       AUTHENTICATED staff page-load journey (sign-in once with the synthetic staging user; per iteration:
                the 14 boot RPCs the app fires, three list reads, the customer_group_summary view, customer_brief, receivables_aging)
                --model open   --rate R --duration S --max-vus N      (k6 constant-arrival-rate equivalent: scenarios C and E)
                --model closed --stages "60:10,180:10,60:25,180:25,60:0" (k6 ramping-vus equivalent: scenario D)
Production policy: only 'functional' may run against --env prod (enforced). The journey scenario is refused for prod.
Results: JSON per run (meta, totals, per-endpoint metrics, iteration metrics)."""
import argparse, json, os, sys, time, threading, statistics, http.client, ssl, platform, datetime
from urllib.parse import urlsplit
VERSION = '1.1.0'
EDGE_FUNCTIONS = ['send-push','ai-order','brains-sync','mnt-import','agent-chat','mkt','market-intel','headhunter','data-import','erp-audit','ai-designer','partner-counts','voice-order','partner-display','fv-photo','secretary','partner-insights','partner-rewards','portal-media','expense-ocr','catalog-files','opp-message','creative-ai','hs-order-read','order-read','site-check','salla','reels-drive','reels-worker','portal-banner-seed','frappe-invoice','season-radar','portal-transfer-read','purchasing-ai','price-watch','ads-studio','finance-ai','brand-kit','product-assistant','smsa','collection-receipt-read','couriers','video-agent','customer-identity','promote-earn','otp-send','product-expert','display-worker','launch-ai','cert-verify','stock-mail','coverage-locate','transfer-reco','stock-catalog','wtb-google-info','wa-ai-webhook','wa-ai-send','wa-ai-connect','tutorial-attach','hf-designs','price-check']
BOOT_RPCS = ['app_live_modules','cp_whoami','mnt_report_whoami','sn_whoami','od_whoami','cert_whoami','inv_whoami','pn_whoami','mkt_publish_whoami','wa_ai_whoami','pag_summary','exp_intel_whoami','wl_me','nc_unread_count']

def load_env(path):
    env = {}
    for line in open(path):
        line = line.strip()
        if line and not line.startswith('#') and '=' in line:
            k, v = line.split('=', 1); env[k] = v
    return env

# ------------------------------------------------------------------ connection pool (keep-alive shared across virtual users)
class Pool:
    def __init__(self, timeout=30): self.lock = threading.Lock(); self.free = {}; self.timeout = timeout; self.created = 0
    def get(self, u):
        with self.lock:
            l = self.free.setdefault(u.netloc, [])
            if l: return l.pop()
            self.created += 1
        host, _, port = u.netloc.partition(':')
        if u.scheme == 'https': return http.client.HTTPSConnection(host, int(port) if port else 443, timeout=self.timeout, context=ssl.create_default_context())
        return http.client.HTTPConnection(host, int(port) if port else 80, timeout=self.timeout)
    def put(self, u, c):
        with self.lock: self.free.setdefault(u.netloc, []).append(c)
POOL = Pool()
def request(method, url, headers, body=None, _retry=True):
    u = urlsplit(url); c = POOL.get(u); t0 = time.perf_counter()
    try:
        h = dict(headers); h.setdefault('User-Agent', f'techana-audit-harness/{VERSION}')
        if body is not None: h.setdefault('Content-Length', str(len(body)))
        c.request(method, u.path + ('?' + u.query if u.query else ''), body=body, headers=h)
        r = c.getresponse(); data = r.read(); POOL.put(u, c)
        return r.status, data, (time.perf_counter() - t0) * 1000, None
    except Exception as e:
        try: c.close()
        except Exception: pass
        if _retry and isinstance(e, (http.client.RemoteDisconnected, BrokenPipeError, ConnectionResetError, http.client.CannotSendRequest, http.client.BadStatusLine, http.client.ResponseNotReady)):
            return request(method, url, headers, body, _retry=False)
        return 0, b'', (time.perf_counter() - t0) * 1000, type(e).__name__ + ': ' + str(e)[:80]

# ------------------------------------------------------------------ anonymous endpoint set (scenarios A/B/D-lite)
def build_endpoints(env_name, env):
    sb = env['STAGING_SUPABASE_URL'] if env_name == 'staging' else env['PROD_SUPABASE_URL']
    key = env['STAGING_ANON_KEY'] if env_name == 'staging' else env['PROD_ANON_KEY']
    H = {'apikey': key, 'Authorization': 'Bearer ' + key, 'Accept': 'application/json'}
    HJ = dict(H, **{'Content-Type': 'application/json'})
    E = []
    def add(id, method, url, headers=None, body=None, expect=(200,), group='rest', load=False, note=''):
        E.append(dict(id=id, method=method, url=url, headers=headers or {}, body=body, expect=list(expect), group=group, load=load, note=note))
    add('auth.health', 'GET', sb + '/auth/v1/health', H, expect=(200,), group='auth', load=True)
    add('auth.settings', 'GET', sb + '/auth/v1/settings', H, expect=(200,), group='auth', load=True)
    for t in ['products', 'customers', 'salespeople', 'orders', 'expense_cost_centers']:
        add(f'rest.table.{t}.anon', 'GET', f'{sb}/rest/v1/{t}?select=id&limit=5', H, expect=(401, 200), group='rest-table', load=True, note='anon has no table grant -> 401 (secure); expense_cost_centers carries a stray anon grant -> 200 [] (RLS hides rows)')
    add('rest.table.unknown', 'GET', f'{sb}/rest/v1/__audit_nonexistent__?select=id', H, expect=(404,), group='rest-table', note='invalid resource -> 404')
    add('rest.table.noauth', 'GET', f'{sb}/rest/v1/products?select=id&limit=1', {}, expect=(401,), group='rest-table', note='no apikey -> 401')
    add('rest.table.badkey', 'GET', f'{sb}/rest/v1/products?select=id&limit=1', {'apikey': 'invalid', 'Authorization': 'Bearer invalid'}, expect=(401,), group='rest-table', note='bad key -> 401')
    for fn in ['app_live_modules', 'cp_whoami', 'sn_whoami', 'nc_unread_count', 'pag_summary', 'wl_me']:
        add(f'rest.rpc.{fn}.anon', 'POST', f'{sb}/rest/v1/rpc/{fn}', HJ, body='{}', expect=(200, 401, 403, 404), group='rest-rpc', load=True, note='read-only whoami/summary RPC called as anon')
    add('rest.rpc.portal_display_event.invalid', 'POST', f'{sb}/rest/v1/rpc/portal_display_event', HJ, body=json.dumps({'p_token': 'audit-invalid-token', 'p_video': '00000000-0000-0000-0000-000000000000', 'p_kind': 'play'}), expect=(400, 401, 403, 404, 500), group='rest-rpc', note='invalid token must be rejected before any write')
    add('rest.rpc.unknown', 'POST', f'{sb}/rest/v1/rpc/__audit_missing_fn__', HJ, body='{}', expect=(404,), group='rest-rpc', note='invalid rpc -> 404')
    add('rest.rpc.bad_json', 'POST', f'{sb}/rest/v1/rpc/cp_whoami', HJ, body='{not json', expect=(400,), group='rest-rpc', note='malformed body -> 400')
    add('storage.public.missing', 'GET', f'{sb}/storage/v1/object/public/marketing/__audit_missing__.png', H, expect=(400, 404), group='storage', load=True, note='public bucket, missing object')
    add('storage.bucket.list.anon', 'GET', f'{sb}/storage/v1/bucket', H, expect=(200, 400, 401, 403), group='storage', note='bucket listing as anon returns [] or is rejected')
    add('realtime.health', 'GET', f'{sb}/realtime/v1/api/health', H, expect=(200, 401, 404), group='realtime', note='reachability only; Realtime is not used by the app')
    add('graphql.probe', 'POST', f'{sb}/graphql/v1', HJ, body='{"query":"{ __typename }"}', expect=(200, 400, 404, 500), group='graphql', note='pg_graphql is not installed')
    if env_name == 'prod':
        app = env['PROD_APP_URL']
        for pth, note in [('/', 'SSR home'), ('/auth', 'login page'), ('/p', 'partner portal entry'), ('/__audit_missing__', 'unknown route')]:
            add(f'app{pth.replace("/", ".") or ".root"}', 'GET', app + pth, {'Accept': 'text/html'}, expect=(200, 404), group='worker', note=note)
        for s in EDGE_FUNCTIONS:
            add(f'fn.{s}.preflight', 'OPTIONS', f'{sb}/functions/v1/{s}', {'Origin': app, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type,apikey,x-client-info'}, expect=(200, 204), group='functions', note='CORS preflight only, no business logic')
    return E

def do_request(ep, timeout=30):
    body = ep['body'].encode() if ep['body'] is not None else None
    status, data, ms, err = request(ep['method'], ep['url'], ep['headers'], body)
    return dict(status=status, ms=ms, bytes=len(data), ok=(status in ep['expect']) and status != 0, err=err, snippet=data[:120].decode('utf-8', 'ignore'), timeout=bool(err and 'timed out' in err))

# ------------------------------------------------------------------ metrics
def pct(xs, p):
    if not xs: return None
    xs = sorted(xs); k = (len(xs) - 1) * p / 100; f = int(k); c = min(f + 1, len(xs) - 1)
    return xs[f] + (xs[c] - xs[f]) * (k - f)
def summarize(samples, wall):
    by = {}
    for s in samples: by.setdefault(s['id'], []).append(s)
    rows = []
    for id, ss in by.items():
        ms = [s['ms'] for s in ss]; errs = [s for s in ss if not s['ok']]
        rows.append(dict(id=id, group=ss[0].get('group', ''), n=len(ss), ok=len(ss) - len(errs), fail=len(errs), rps=round(len(ss) / wall, 2) if wall else None,
                         avg=round(statistics.mean(ms), 1), p50=round(pct(ms, 50), 1), p90=round(pct(ms, 90), 1), p95=round(pct(ms, 95), 1), p99=round(pct(ms, 99), 1), max=round(max(ms), 1), min=round(min(ms), 1),
                         bytes_avg=round(statistics.mean([s['bytes'] for s in ss])), error_rate=round(100 * len(errs) / len(ss), 1), timeouts=sum(1 for s in ss if s.get('timeout')), statuses=sorted({s['status'] for s in ss}),
                         sample_error=(errs[0].get('err') or errs[0].get('snippet')) if errs else None))
    rows.sort(key=lambda r: r['id'])
    req = [s for s in samples if not s['id'].startswith('_')]
    tot = dict(requests=len(req), ok=sum(1 for s in req if s['ok']), failed=sum(1 for s in req if not s['ok']), wall_s=round(wall, 1), rps=round(len(req) / wall, 2) if wall else None,
               p50=round(pct([s['ms'] for s in req], 50), 1) if req else None, p95=round(pct([s['ms'] for s in req], 95), 1) if req else None, p99=round(pct([s['ms'] for s in req], 99), 1) if req else None, max=round(max(s['ms'] for s in req), 1) if req else None)
    return rows, tot

# ------------------------------------------------------------------ authenticated journey
class Auth:
    def __init__(self, sb, key, email, pw): self.sb, self.key, self.email, self.pw = sb, key, email, pw; self.token = None; self.lock = threading.Lock(); self.last = 0; self.signins = 0
    def sign_in(self, force=False):
        with self.lock:
            if self.token and not force: return self.token
            if force and time.time() - self.last < 20: return self.token   # throttle re-sign-ins
            status, data, ms, err = request('POST', f'{self.sb}/auth/v1/token?grant_type=password', {'apikey': self.key, 'Content-Type': 'application/json', 'Accept': 'application/json'}, json.dumps({'email': self.email, 'password': self.pw}).encode())
            if status != 200: raise RuntimeError(f'sign-in failed: HTTP {status} {data[:100]!r} {err or ""}')
            self.token = json.loads(data)['access_token']; self.last = time.time(); self.signins += 1
            return self.token

def journey_iteration(sb, key, auth, record, vu):
    t_it = time.perf_counter(); tok = auth.sign_in()
    H = {'apikey': key, 'Authorization': 'Bearer ' + tok, 'Accept': 'application/json'}
    HJ = dict(H, **{'Content-Type': 'application/json'})
    def step(id, method, path, headers, body=None, expect=(200, 206)):
        status, data, ms, err = request(method, sb + path, headers, body)
        if status == 401:
            auth.sign_in(force=True)
        record(dict(id=id, group='journey', status=status, ms=ms, bytes=len(data), ok=(status in expect), err=err, snippet=data[:120].decode('utf-8', 'ignore'), timeout=bool(err and 'timed out' in err), vu=vu))
        return status, data
    for fn in BOOT_RPCS: step(f'boot.{fn}', 'POST', f'/rest/v1/rpc/{fn}', HJ, b'{}')
    st, data = step('list.customers', 'GET', '/rest/v1/customers?select=id,name,city&order=name&limit=50', H)
    ids = []
    try: ids = [r['id'] for r in json.loads(data)] if st == 200 else []
    except Exception: ids = []
    step('list.products', 'GET', '/rest/v1/products?select=id,sku,name&limit=50', H)
    step('list.orders', 'GET', '/rest/v1/orders?select=id,status,created_at&order=created_at.desc&limit=50', H)
    step('view.customer_group_summary', 'GET', '/rest/v1/customer_group_summary?select=customer_id,name,net_sales_ytd&limit=50', H)
    if ids: step('rpc.customer_brief', 'POST', '/rest/v1/rpc/customer_brief', HJ, json.dumps({'p_customer_id': ids[0]}).encode())
    step('rpc.receivables_aging', 'POST', '/rest/v1/rpc/receivables_aging', HJ, json.dumps({'p_as_of': datetime.date.today().isoformat()}).encode())
    record(dict(id='_iteration', group='journey', status=200, ms=(time.perf_counter() - t_it) * 1000, bytes=0, ok=True, err=None, snippet='', timeout=False, vu=vu))

def run_journey(args, env):
    sb = env['STAGING_SUPABASE_URL']; key = env['STAGING_ANON_KEY']
    auth = Auth(sb, key, env['STAGING_TEST_EMAIL'], env['STAGING_TEST_PASSWORD']); auth.sign_in()
    samples = []; lock = threading.Lock(); stop = threading.Event(); t0 = time.perf_counter(); abort = [None]; active = [0]; dropped = [0]; timeline = []
    def record(s):
        s['t'] = time.perf_counter() - t0
        with lock: samples.append(s)
    def one(vu):
        with lock: active[0] += 1
        try: journey_iteration(sb, key, auth, record, vu)
        except Exception as e: record(dict(id='_iteration_error', group='journey', status=0, ms=0, bytes=0, ok=False, err=type(e).__name__ + ': ' + str(e)[:80], snippet='', timeout=False, vu=vu))
        finally:
            with lock: active[0] -= 1
    def guard_and_progress():
        last_print = 0
        while not stop.is_set():
            time.sleep(1)
            now = time.perf_counter() - t0
            with lock: recent = [s for s in samples if s['t'] > now - 10 and not s['id'].startswith('_')]; its = sum(1 for s in samples if s['id'] == '_iteration'); n_all = sum(1 for s in samples if not s['id'].startswith('_'))
            if len(recent) >= 30:
                er = sum(1 for s in recent if not s['ok']) / len(recent); p95 = pct([s['ms'] for s in recent], 95)
                if er > 0.2 or p95 > 10000: abort[0] = f'ABORT guard at {now:.0f}s: error_rate={er:.0%} p95={p95:.0f}ms'; stop.set(); return
            if now - last_print >= 30:
                last_print = now; p95r = pct([s['ms'] for s in recent], 95) if recent else 0; err = sum(1 for s in recent if not s['ok'])
                print(f'[{now:6.0f}s] iterations={its} requests={n_all} active_vus={active[0]} rps(10s)={len(recent)/10:.1f} p95(10s)={p95r:.0f}ms errors(10s)={err} dropped={dropped[0]} signins={auth.signins}', flush=True)
                timeline.append(dict(t=round(now), iterations=its, requests=n_all, active_vus=active[0], rps_10s=round(len(recent) / 10, 2), p95_10s=round(p95r or 0), errors_10s=err))
    threading.Thread(target=guard_and_progress, daemon=True).start()
    if args.model == 'open':
        interval = 1.0 / args.rate; deadline = t0 + args.duration; next_t = time.perf_counter(); threads = []
        while time.perf_counter() < deadline and not stop.is_set():
            now = time.perf_counter()
            if now >= next_t:
                next_t += interval
                if active[0] < args.max_vus: th = threading.Thread(target=one, args=(len(threads) % args.max_vus,), daemon=True); th.start(); threads.append(th)
                else: dropped[0] += 1
            else: time.sleep(min(0.01, next_t - now))
        for th in threads: th.join(timeout=60)
    else:  # closed model with stages
        stages = [(int(a), int(b)) for a, b in (x.split(':') for x in args.stages.split(','))]; total = sum(s for s, _ in stages)
        def target_at(now):
            prev, acc = 0, 0
            for dur, tgt in stages:
                if now <= acc + dur: return int(round(prev + (tgt - prev) * (now - acc) / max(dur, 1)))
                prev, acc = tgt, acc + dur
            return 0
        workers = {}
        current = [0]
        def worker(idx):
            while not stop.is_set() and idx < current[0]:
                one(idx); time.sleep(args.think)
        while True:
            now = time.perf_counter() - t0
            if now > total or stop.is_set(): break
            current[0] = target_at(now)
            for idx in range(len(workers), current[0]):
                workers[idx] = threading.Thread(target=worker, args=(idx,), daemon=True); workers[idx].start()
            time.sleep(0.5)
        current[0] = 0
        for th in workers.values(): th.join(timeout=60)
    stop.set(); wall = time.perf_counter() - t0
    rows, tot = summarize([s for s in samples], wall)
    its = [s['ms'] for s in samples if s['id'] == '_iteration']
    iteration = dict(count=len(its), rate_per_s=round(len(its) / wall, 3) if wall else None, p50=round(pct(its, 50), 1) if its else None, p95=round(pct(its, 95), 1) if its else None, p99=round(pct(its, 99), 1) if its else None, max=round(max(its), 1) if its else None, errors=sum(1 for s in samples if s['id'] == '_iteration_error'), dropped=dropped[0])
    meta = dict(harness=f'techana-audit-harness/{VERSION}', python=platform.python_version(), host_os=platform.platform(), run_at_utc=datetime.datetime.utcnow().isoformat() + 'Z', env='staging', scenario='journey', label=args.label, model=args.model, rate_per_s=args.rate if args.model == 'open' else None, max_vus=args.max_vus if args.model == 'open' else None, stages=args.stages if args.model == 'closed' else None, think_time_s=args.think if args.model == 'closed' else None, duration_s=round(wall, 1), user='one synthetic manager account (audit.loadtest@techana.test) on staging; token shared by all virtual users', journey='14 boot RPCs + customers/products/orders lists + customer_group_summary view + customer_brief + receivables_aging', dataset='staging: schema twin, near-empty tables, no cron, no Edge Functions; ap-northeast-2 (~180 ms RTT)', aborted=abort[0], sign_ins=auth.signins, connections_opened=POOL.created)
    out = dict(meta=meta, totals=tot, iteration=iteration, endpoints=rows, timeline=timeline)
    os.makedirs(args.outdir, exist_ok=True)
    fn = os.path.join(args.outdir, f"staging_journey_{args.label}_{datetime.datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}.json")
    json.dump(out, open(fn, 'w'), indent=1)
    print(f"\n== staging/journey/{args.label} == model={args.model} requests={tot['requests']} ok={tot['ok']} failed={tot['failed']} wall={tot['wall_s']}s rps={tot['rps']} p50={tot['p50']}ms p95={tot['p95']}ms p99={tot['p99']}ms max={tot['max']}ms | iterations={iteration['count']} ({iteration['rate_per_s']}/s) p50={iteration['p50']}ms p95={iteration['p95']}ms dropped={iteration['dropped']} {('ABORTED: ' + abort[0]) if abort[0] else ''}")
    print(f"{'endpoint':34s} {'n':>6s} {'fail':>4s} {'avg':>8s} {'p50':>8s} {'p95':>8s} {'p99':>8s} {'max':>8s} {'err%':>5s}")
    for r in rows: print(f"{r['id']:34s} {r['n']:6d} {r['fail']:4d} {r['avg']:8.1f} {r['p50']:8.1f} {r['p95']:8.1f} {r['p99']:8.1f} {r['max']:8.1f} {r['error_rate']:5.1f}")
    print('saved', fn)

# ------------------------------------------------------------------ anonymous scenarios (v1.0 behaviour)
def run_anon(args, env):
    eps = build_endpoints(args.env, env)
    if args.only: eps = [e for e in eps if any(x in e['id'] for x in args.only.split(','))]
    samples = []; t_start = time.perf_counter(); aborted = None
    if args.scenario == 'functional':
        for e in eps:
            r = do_request(e); r.update(id=e['id'], group=e['group']); samples.append(r)
            print(f"{e['id']:44s} {e['method']:7s} -> {r['status']:3d} {'OK ' if r['ok'] else 'UNEXPECTED'} {r['ms']:8.1f} ms  {r['bytes']:6d} B  {('' if r['ok'] else (r['err'] or r['snippet']))[:70]}")
    elif args.scenario == 'baseline':
        for e in [x for x in eps if x['load']]:
            for i in range(args.reps):
                r = do_request(e); r.update(id=e['id'], group=e['group']); samples.append(r)
    elif args.scenario == 'concurrency':
        load_eps = [x for x in eps if x['load']]; deadline = time.perf_counter() + args.duration; lock = threading.Lock(); stop = threading.Event(); abort = [None]
        def worker(wid):
            i = wid
            while time.perf_counter() < deadline and not stop.is_set():
                e = load_eps[i % len(load_eps)]; i += 1
                r = do_request(e); r.update(id=e['id'], group=e['group'], t=time.perf_counter() - t_start, vu=wid)
                with lock: samples.append(r)
                time.sleep(args.think)
        def guard():
            while time.perf_counter() < deadline and not stop.is_set():
                time.sleep(2)
                with lock: recent = [s for s in samples if s['t'] > time.perf_counter() - t_start - 10]
                if len(recent) >= 20:
                    er = sum(1 for s in recent if not s['ok']) / len(recent); p95 = pct([s['ms'] for s in recent], 95)
                    if er > 0.2 or p95 > 10000: abort[0] = f'ABORT guard: error_rate={er:.0%} p95={p95:.0f}ms'; stop.set()
        ths = [threading.Thread(target=worker, args=(w,), daemon=True) for w in range(args.vus)] + [threading.Thread(target=guard, daemon=True)]
        [t.start() for t in ths]; [t.join() for t in ths[:-1]]; stop.set(); aborted = abort[0]
    wall = time.perf_counter() - t_start
    rows, tot = summarize(samples, wall)
    meta = dict(harness=f'techana-audit-harness/{VERSION}', python=platform.python_version(), host_os=platform.platform(), run_at_utc=datetime.datetime.utcnow().isoformat() + 'Z', env=args.env, scenario=args.scenario, vus=(args.vus if args.scenario == 'concurrency' else 1), duration_s=round(wall, 1), reps=args.reps if args.scenario == 'baseline' else None, think_time_s=args.think if args.scenario == 'concurrency' else None, dataset='staging: schema twin of production, near-empty tables (0 edge functions, 0 cron jobs)' if args.env == 'staging' else 'production: live data, single-request probes only', aborted=aborted, note='anon role only; RLS applies')
    out = dict(meta=meta, totals=tot, endpoints=rows)
    os.makedirs(args.outdir, exist_ok=True)
    fn = os.path.join(args.outdir, f"{args.env}_{args.scenario}_{'v%d_' % args.vus if args.scenario == 'concurrency' else ''}{datetime.datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}.json")
    json.dump(out, open(fn, 'w'), indent=1)
    print(f"\n== {args.env}/{args.scenario} == requests={tot['requests']} ok={tot['ok']} failed={tot['failed']} wall={tot['wall_s']}s rps={tot['rps']} p50={tot['p50']}ms p95={tot['p95']}ms p99={tot['p99']}ms max={tot['max']}ms {('ABORTED: ' + aborted) if aborted else ''}")
    if args.scenario != 'functional':
        print(f"{'endpoint':44s} {'n':>5s} {'fail':>4s} {'avg':>8s} {'p50':>8s} {'p95':>8s} {'p99':>8s} {'max':>8s} {'err%':>5s}")
        for r in rows: print(f"{r['id']:44s} {r['n']:5d} {r['fail']:4d} {r['avg']:8.1f} {r['p50']:8.1f} {r['p95']:8.1f} {r['p99']:8.1f} {r['max']:8.1f} {r['error_rate']:5.1f}")
    print('saved', fn)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--env', required=True, choices=['staging', 'prod']); ap.add_argument('--scenario', required=True, choices=['functional', 'baseline', 'concurrency', 'journey'])
    ap.add_argument('--vus', type=int, default=5); ap.add_argument('--duration', type=int, default=20); ap.add_argument('--reps', type=int, default=15); ap.add_argument('--think', type=float, default=0.0)
    ap.add_argument('--model', choices=['open', 'closed'], default='open'); ap.add_argument('--rate', type=float, default=0.3); ap.add_argument('--max-vus', dest='max_vus', type=int, default=20); ap.add_argument('--stages', default='60:10,180:10,60:25,180:25,60:0'); ap.add_argument('--label', default='run')
    ap.add_argument('--targets', required=True); ap.add_argument('--outdir', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'loadtest_results')); ap.add_argument('--only', default='')
    a = ap.parse_args(); env = load_env(a.targets)
    if a.env == 'prod' and a.scenario != 'functional': sys.exit('REFUSED: only the functional scenario (single requests) may run against production in this audit.')
    if a.scenario == 'journey':
        if a.env != 'staging': sys.exit('REFUSED: journeys run on staging only.')
        run_journey(a, env)
    else: run_anon(a, env)
