#!/usr/bin/env python3
"""Ratchet on fixed sleeps in the test steps: the count may go down, never up.

Counts both runners while the scenarios move to Playwright Test: page.wait_for_timeout and time.sleep in Python,
page.waitForTimeout in JavaScript. A fixed wait passes on a fast machine and fails on a slow one,
which is how GM-59 and GM-61 became flaky. New steps wait for a condition instead (expect(...),
page.wait_for_function, window.__gameState()), and game tests drive time with window.__gameTest.
When you remove fixed waits, lower BASELINE to the new count in the same pull request.
"""
import glob, os, re, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BASELINE = 139
files = [f for ext in ('py', 'js', 'mjs') for f in
         glob.glob(os.path.join(R, 'tests', '**', '*.' + ext), recursive=True) + glob.glob(os.path.join(R, 'games', '*', 'tests', '**', '*.' + ext), recursive=True)]
files += [os.path.join(R, 'playwright.config.js')]
pat = re.compile(r'wait_for_timeout\(|time\.sleep\(|waitForTimeout\(')
n = sum(len(pat.findall(open(f, encoding='utf-8').read())) for f in files if os.path.basename(f) != 'check_waits.py')
if n > BASELINE:
    sys.exit('check_waits: %d fixed waits in the test steps, the limit is %d. Wait for a condition instead (see tests/README.md, Determinism rules).' % (n, BASELINE))
print('check_waits: ok (%d of %d)%s' % (n, BASELINE, '; lower BASELINE to %d' % n if n < BASELINE else ''))
