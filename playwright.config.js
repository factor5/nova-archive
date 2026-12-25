// Playwright Test with playwright-bdd: the Gherkin scenarios run here, one project per area (tests/README.md).
// FEATURES lists every feature file under its project; tests/support/check_affected.py fails if one is missing.
// Keep the paths as plain quoted strings: tools/affected.py reads them from this file.
import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const FEATURES = {
  app: [
    'tests/features/01-library-browsing.feature',
    'tests/features/02-reading-status.feature',
    'tests/features/03-ratings-and-notes.feature',
    'tests/features/04-reading-lists.feature',
    'tests/features/05-book-page.feature',
    'tests/features/06-my-books.feature',
    'tests/features/07-open-library.feature',
    'tests/features/08-themes.feature',
    'tests/features/09-persistence-and-sync.feature',
    'tests/features/10-offline-and-updates.feature',
    'tests/features/11-navigation-and-accessibility.feature',
    'tests/features/12-data-integrity.feature',
  ],
  shell: ['tests/features/13-games.feature'],
  'game-forever-war': ['games/forever-war/tests/forever-war.feature'],
  'game-neuromancer': ['games/neuromancer/tests/neuromancer.feature'],
  'game-doomsday-book': ['games/doomsday-book/tests/doomsday-book.feature'],
  'game-dune': ['games/dune/tests/dune.feature'],
  'game-deathworld': ['games/deathworld/tests/deathworld.feature'],
};
const STEPS = {
  app: ['tests/fixtures.js', 'tests/steps/*.js', '!tests/steps/games.js'],
  shell: ['tests/fixtures.js', 'tests/steps/common.js', 'tests/steps/games.js'],
  'game-forever-war': ['tests/fixtures.js', 'tests/steps/common.js', 'tests/steps/games.js', 'games/forever-war/tests/steps.js'],
  'game-neuromancer': ['tests/fixtures.js', 'tests/steps/common.js', 'tests/steps/games.js', 'games/neuromancer/tests/steps.js'],
  'game-doomsday-book': ['tests/fixtures.js', 'tests/steps/common.js', 'tests/steps/games.js', 'games/doomsday-book/tests/steps.js'],
  'game-dune': ['tests/fixtures.js', 'tests/steps/common.js', 'tests/steps/games.js', 'games/dune/tests/steps.js'],
  'game-deathworld': ['tests/fixtures.js', 'tests/steps/common.js', 'tests/steps/games.js', 'games/deathworld/tests/steps.js'],
};

const PORT = Number(process.env.NOVA_TEST_PORT || 4173);
const CI = !!process.env.CI;

export default defineConfig({
  projects: Object.keys(FEATURES).map(name => ({
    name,
    testDir: defineBddConfig({
      outputDir: `.features-gen/${name}`,
      features: FEATURES[name],
      steps: STEPS[name],
      tags: 'not @manual and not @wip',
    }),
  })),
  fullyParallel: true,
  forbidOnly: CI,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 6_000 },
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    actionTimeout: 8_000,
    navigationTimeout: 8_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `node tests/support/serve.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: !CI,
    stdout: 'ignore',
  },
});
