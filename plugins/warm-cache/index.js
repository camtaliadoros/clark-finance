import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { warmSite } from './warm.js';

const WAIT_FOR_LIVE_MS = 3 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const prerenderedRoutes = async (publishDir) => {
  const manifest = JSON.parse(await readFile(join(publishDir, 'prerender-manifest.json'), 'utf8'));
  return Object.keys(manifest.routes).filter(
    (route) => !route.startsWith('/api/') && !route.startsWith('/_') && !/\.\w+$/.test(route),
  );
};

// Netlify can report a deploy as finished a little before the site serves it,
// so wait until this build's own asset is served before warming.
const waitUntilLive = async (baseUrl, buildId) => {
  const probe = `${baseUrl}/_next/static/${buildId}/_buildManifest.js`;
  const deadline = Date.now() + WAIT_FOR_LIVE_MS;
  while (Date.now() < deadline) {
    const res = await fetch(probe, { method: 'HEAD' }).catch(() => null);
    if (res?.ok) return true;
    await sleep(5000);
  }
  return false;
};

export const onSuccess = async ({ constants, utils }) => {
  // Never fail or block a deploy over warming.
  try {
    const baseUrl = process.env.CONTEXT === 'production' ? process.env.URL : process.env.DEPLOY_PRIME_URL;
    if (!baseUrl) return;

    const buildId = (await readFile(join(constants.PUBLISH_DIR, 'BUILD_ID'), 'utf8')).trim();
    const routes = await prerenderedRoutes(constants.PUBLISH_DIR);

    const started = Date.now();
    if (!(await waitUntilLive(baseUrl, buildId))) {
      const summary = `${baseUrl} wasn't serving build ${buildId} after 3 minutes; skipped.`;
      console.log(`warm-cache: ${summary}`);
      utils.status.show({ title: 'Cache warming skipped', summary });
      return;
    }
    const waited = Math.round((Date.now() - started) / 1000);
    console.log(`warm-cache: warming ${routes.length} pages on ${baseUrl}`);
    const { summary } = await warmSite(baseUrl, routes, (line) => console.log(`warm-cache: ${line}`));
    utils.status.show({ title: 'Cache warmed', summary: `${summary} Waited ${waited}s for ${baseUrl} to go live.` });
  } catch (error) {
    console.log(`warm-cache: skipped (${error.message})`);
    utils.status.show({ title: 'Cache warming skipped', summary: error.message });
  }
};
