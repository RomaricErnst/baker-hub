#!/usr/bin/env node
// Round 98: runs phone specs under moved wall clocks, to find tests (or app paths) that depend on the time of day or
// the day of the week. Not part of CI (run on demand: `npm run test:clock-sweep -- …`).
//
// Each job is one Playwright run of the chosen specs with the wall clock moved to one time (tests/mobile/clock-shift.cjs,
// loaded through NODE_OPTIONS: the runner's Date and every page's Date start at that time and run on in real time; a
// spec that pins its own clock still wins). It needs the built app already served (the config's webServer is not
// started; one server serves every job): `npm run build && npm run start -- --hostname localhost --port 3015`.
//
// Options (all optional):
//   --specs a,b         spec files (names under tests/mobile; default: the curated specs that read the wall clock)
//   --grep text         only tests whose title matches
//   --times 00:30,03:00 local times of day (default 00:30,03:00,06:45,09:30,12:00,15:15,18:45,21:30,23:50)
//   --days  2026-12-28,…  dates (default Mon 28 Dec 2026, Wed 30 Dec, Fri 29 Jan 2027, Sat 30 Jan, Sun 31 Jan: month end)
//   --zones Asia/Singapore,UTC   time zones (Node's TZ and the browser's, for specs that set none; default Asia/Singapore)
//   --config file       Playwright config (default playwright.mobile.config.cjs, WebKit iPhones; its webServer is dropped)
//   --base url          where the app is served (default: the config's baseURL, http://localhost:3015)
//   --project name      Playwright project (default: the config's first)
//   --workers n         Playwright workers per job (default 2)
//   --jobs n            jobs at once (default 1)
//   --out file          JSON results (default test-results/clock-sweep-results.json)
// Example: node tests/mobile/clock-sweep.cjs --specs planning-calendar.spec.cjs --grep "levain known peak" \
//            --zones UTC,Asia/Singapore --times 02:50,09:30 --days 2026-12-22
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const list = (v) => String(v).split(',').map(s => s.trim()).filter(Boolean);

// The curated specs whose code reads the real wall clock (new Date() / Date.now() outside a pinned clock).
const WALL_CLOCK_SPECS = ['header', 'rebake', 'calendar-update', 'nav-v2', 'journey-route', 'recipe-inline-times',
  'custom-bake-time-question', 'polish-fixes', 'planning-calendar', 'scheduling-feedback', 'preparation-hierarchy',
  'audit-production-fixes', 'resume-protection', 'blake-feedback', 'bake-journal', 'page-headings', 'my-bake-summary',
  'reload-resume', 'bake-closing', 'about-back', 'round9-flow', 'round13', 'round15', 'round17', 'round23', 'round37',
  'round56', 'round63', 'round70', 'round74'].map(s => `${s}.spec.cjs`);

const specs = list(opt('specs', WALL_CLOCK_SPECS.join(',')));
const grep = opt('grep');
const times = list(opt('times', '00:30,03:00,06:45,09:30,12:00,15:15,18:45,21:30,23:50'));
const days = list(opt('days', '2026-12-28,2026-12-30,2027-01-29,2027-01-30,2027-01-31'));
const zones = list(opt('zones', 'Asia/Singapore'));
const config = path.resolve(ROOT, opt('config', 'playwright.mobile.config.cjs'));
const project = opt('project');
const workers = Number(opt('workers', 2));
const parallel = Number(opt('jobs', 1));
const outFile = path.resolve(opt('out', path.join(ROOT, 'test-results/clock-sweep-results.json')));
const base = opt('base');

// The config as given, without its webServer (the app is served once for all jobs), with absolute paths (the wrapper
// lives in the temp folder) and, with --base, that origin for the pages and their stored pointers.
const wrapper = path.join(os.tmpdir(), `bh-clock-sweep-${process.pid}.config.cjs`);
fs.writeFileSync(wrapper, `const path=require('path');
const cfg=require(${JSON.stringify(config)});
const dir=${JSON.stringify(path.dirname(config))};
const base=${JSON.stringify(base ?? null)};
const use={...cfg.use};
if(base){use.baseURL=base;use.storageState={cookies:[],origins:[{origin:base,localStorage:[{name:'bh_pointers_v1',value:'all'}]}]};}
module.exports={...cfg,webServer:undefined,maxFailures:0,testDir:path.resolve(dir,cfg.testDir||'.'),outputDir:path.resolve(dir,cfg.outputDir||'test-results/clock-sweep'),use};
`);
const playwright = path.join(ROOT, '.ci-tools/node_modules/@playwright/test/cli.js');
const shift = path.join(__dirname, 'clock-shift.cjs');

/** The instant of a local date and time in a zone (no library: two passes of the zone's offset). */
function zonedInstant(day, hm, zone) {
  const wall = Date.parse(`${day}T${hm.split(':').length > 2 ? hm : `${hm}:00`}Z`);
  if (!Number.isFinite(wall)) throw new Error(`Not a date and time: ${day} ${hm}`);
  const offsetAt = (t) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(t)).map(p => [p.type, p.value]));
    return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second) - t;
  };
  let t = wall - offsetAt(wall);
  t = wall - offsetAt(t);
  return new Date(t);
}

const jobs = [];
for (const zone of zones) for (const day of days) for (const hm of times) jobs.push({ zone, day, hm, at: zonedInstant(day, hm, zone) });

function runJob(job) {
  return new Promise((resolve) => {
    const report = path.join(os.tmpdir(), `bh-clock-sweep-${process.pid}-${jobs.indexOf(job)}.json`);
    const cli = [playwright, 'test', `--config=${wrapper}`, `--workers=${workers}`, '--reporter=json', ...specs.map(s => s.includes('/') ? s : `tests/mobile/${s}`)];
    if (grep) cli.push('-g', grep);
    if (project) cli.push(`--project=${project}`);
    else cli.push(`--project=${require(config).projects[0].name}`);
    const env = { ...process.env, TZ: job.zone, BH_CLOCK_TZ: job.zone, BH_CLOCK_AT: job.at.toISOString(),
      NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require ${shift}`.trim(), PLAYWRIGHT_JSON_OUTPUT_NAME: report };
    delete env.BH_CLOCK_OFFSET_MS;
    const child = spawn(process.execPath, cli, { cwd: ROOT, env, stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', d => { stderr += d; });
    child.on('close', (code) => {
      const results = [];
      try {
        const walk = (suite, file) => {
          for (const s of suite.suites || []) walk(s, s.file || file);
          for (const spec of suite.specs || []) for (const t of spec.tests) {
            const r = t.results[t.results.length - 1] || {};
            results.push({ file: path.basename(spec.file || file), title: spec.title, status: r.status || t.status,
              error: r.error ? String(r.error.message || '').split('\n').slice(0, 3).join(' ').replace(/\u001b\[[0-9;]*m/g, '').slice(0, 300) : undefined });
          }
        };
        walk(JSON.parse(fs.readFileSync(report, 'utf8')), '');
        fs.unlinkSync(report);
      } catch (e) { results.push({ file: '(run)', title: 'report', status: 'error', error: `${e.message} ${stderr.slice(-300)}` }); }
      resolve({ ...job, at: job.at.toISOString(), code, results });
    });
  });
}

(async () => {
  const done = [];
  let next = 0;
  const weekday = (j) => new Intl.DateTimeFormat('en-GB', { timeZone: j.zone, weekday: 'short' }).format(j.at);
  await Promise.all(Array.from({ length: parallel }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      const r = await runJob(job);
      done.push(r);
      const failed = r.results.filter(t => t.status !== 'passed' && t.status !== 'skipped');
      console.log(`${r.zone} ${weekday(job)} ${r.day} ${r.hm}  ${r.results.length - failed.length}/${r.results.length} passed${failed.length ? `  FAILED: ${failed.map(t => `${t.file} › ${t.title}`).join(' | ')}` : ''}`);
    }
  }));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(done, null, 1));
  try { fs.unlinkSync(wrapper); } catch {}
  const failures = done.flatMap(r => r.results.filter(t => t.status !== 'passed' && t.status !== 'skipped').map(t => ({ ...t, zone: r.zone, day: r.day, hm: r.hm })));
  console.log(`\n${done.length} clocks, ${done.reduce((n, r) => n + r.results.length, 0)} test runs, ${failures.length} failed. Results: ${outFile}`);
  process.exit(failures.length ? 1 : 0);
})();
