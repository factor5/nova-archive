// Steps for 12-data-integrity.feature (no browser). The checks themselves live in tests/support/check_repo.py; each
// step runs it (once per worker) and fails with its lines for the scenario's id, such as DI-03.
import { spawnSync } from 'node:child_process';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { books } from './common.js';

const ROOT = new URL('../../', import.meta.url).pathname;
const python = args => spawnSync('python3', args, { cwd: ROOT, encoding: 'utf8' });
let REPORT = null;

/** Fail with the lines of tests/support/check_repo.py that name `id`. */
export function repoCheck(id) {
  if (!REPORT) {
    const r = python(['tests/support/check_repo.py']);
    if (r.error) throw r.error;
    REPORT = r.stdout.split('\n');
  }
  expect(REPORT.filter(l => l.includes(id)).join('\n'), id).toBe('');
}

const CHECKS = [
  [/^it is a JSON array of 1329 books$/, 'DI-01'],
  [/^every book has string "id", "title", "author" and a list "entries"$/, 'DI-01'],
  [/^no two books share an id$/, 'DI-02'],
  [/^every id equals the slug of the title and of the first author joined by "--"$/, 'DI-02'],
  [/^every entry has an "award" from the 7 known awards$/, 'DI-03'],
  [/^"year" is an integer between 1950 and the current year$/, 'DI-03'],
  [/^"result" is "winner" or "finalist"$/, 'DI-03'],
  [/^a book has at most one entry per award and year and result$/, 'DI-04'],
  [/^no book has an empty entries list$/, 'DI-05'],
  [/^the output is byte-identical to data\.json$/, 'DI-07'],
  [/^no title or author has leading or trailing spaces, double spaces or control characters$/, 'DI-08'],
  [/^the VERSION in sw\.js, every "\?v=" in index\.html and the app-version meta are the same number$/, 'DI-10'],
  [/^the SHELL list in sw\.js names every css\/\*\.css, js\/\*\.js and games\/\*\/icons\/\*\.webp file and each listed file exists$/, 'DI-11'],
  [/^stylesheets, scripts, icons and the manifest link all resolve$/, 'DI-12'],
  [/^"node --check" passes for every js\/\*\.js file$/, 'DI-13'],
  [/^every relative import points to an existing file$/, 'DI-13'],
  [/^no file contains a private key block, a service-account JSON or an API secret$/, 'DI-14'],
  [/^firebase-config\.js holds only the public web config$/, 'DI-14'],
  [/^LICENSE, README\.md, IDEAS\.md, tools\/README\.md and tests\/README\.md exist$/, 'DI-15'],
  [/^every Scenario in tests\/features has exactly one id tag like @LIB-03$/, 'DI-16'],
  [/^no id is used twice$/, 'DI-16'],
];
for (const [pattern, id] of CHECKS) Given(pattern, () => repoCheck(id));

Given(/^data\.json$/, () => {});

Given(/^I run "python3 tests\/support\/gen_facts\.py --check"$/, ({ env }) => {
  env.run = python(['tests/support/gen_facts.py', '--check']);
});

Given(/^it exits 0, meaning tests\/fixtures\/facts\.json is current$/, ({ env }) => {
  expect(env.run.status, env.run.stdout + env.run.stderr).toBe(0);
});

Given(/^the facts agree with the scenarios: 296 books with a win and 629 authors$/, () => {
  expect(books().filter(b => b.entries.some(e => e.result === 'winner')).length).toBe(296);
  expect(new Set(books().map(b => b.author)).size).toBe(629);
});

// check_repo.py builds data.json from tools/raw.txt in a temporary folder and compares it (DI-07)
Given(/^I run "python3 tools\/parse\.py" into a temporary file$/, () => {});
