import { analyticsConfig } from './analytics-config.js';
import { eventParameters } from './analytics-events.js';

export const preferenceKey = 'scram:analytics:v1';
const id = analyticsConfig.measurementId;
const validId = typeof id === 'string' && /^G-[A-Z0-9]{6,20}$/.test(id);
export const available = analyticsConfig.enabled === true && validId &&
  location.protocol === 'https:' && location.origin === analyticsConfig.productionOrigin;
const disabledKey = 'ga-disable-' + id;
const denied = Object.freeze({
  analytics_storage: 'denied', ad_storage: 'denied',
  ad_user_data: 'denied', ad_personalization: 'denied',
});
const pages = {
  home: ['/', 'Scram'],
  documentation: ['/docs/ollama-verification', 'Local Ollama verification'],
  guide: ['/docs', 'Scram documentation'],
  release: ['/releases/v0.1.2', 'Scram v0.1.2 Linux preview'],
  contact: ['/contact', 'Contact Scram'],
  privacy: ['/privacy', 'Scram privacy'],
  terms: ['/terms', 'Scram website terms'],
  error_page: ['/404', 'Page not found'],
};
// These are reviewed static routes and anchors. A GA tag can inspect the browser
// URL as well as our event payload, so skip the tag on any other location.
const anchors = new Set([
  '', '#top', '#main', '#demo', '#problem', '#how', '#features', '#ollama',
  '#calculator', '#start', '#quickstart', '#how-it-works', '#feedback', '#privacy', '#faq',
  '#cloud', '#community', '#support', '#install', '#routes', '#providers', '#budgets',
  '#pricing', '#loops', '#reporting', '#license',
]);
const diagnosed404s = new Map([
  ['/this', 'unknown_page'],
  ['/nonexistent-test-page', 'unknown_page'],
  ['/privacy-policy', 'legacy_route'],
  ['/terms-of-service', 'legacy_route'],
  ['/contact-us', 'legacy_route'],
  ['/docs/nonexistent-test-page', 'missing_documentation'],
  ['/assets/nonexistent-test-image.png', 'missing_resource_reference'],
]);
const approvedCampaigns = {
  linkedin: ['social', 'scram_launch'],
  x: ['social', 'scram_launch'],
  hackernews: ['referral', 'scram_launch'],
  reddit: ['social', 'scram_launch'],
  producthunt: ['referral', 'scram_launch'],
  github: ['referral', 'repository'],
  outreach: ['email', 'developer_outreach'],
};

function campaign() {
  const query = new URLSearchParams(location.search);
  if ([...query].length !== 3) return null;
  const source = query.get('utm_source');
  if (!Object.hasOwn(approvedCampaigns, source)) return null;
  const [medium, name] = approvedCampaigns[source];
  if (query.get('utm_medium') !== medium || query.get('utm_campaign') !== name) return null;
  return { campaign_source: source, campaign_medium: medium, campaign_name: name };
}

const page = Object.hasOwn(pages, document.body.dataset.page) ? document.body.dataset.page : 'error_page';
const [path, title] = pages[page];
const context = {
  page_location: analyticsConfig.productionOrigin + path,
  page_title: title,
  page_referrer: '',
};
let safeReferrer = !document.referrer;
if (document.referrer) {
  try {
    const referrer = new URL(document.referrer);
    const allowedOrigins = [
      analyticsConfig.productionOrigin, 'https://github.com', 'https://www.google.com',
      'https://www.linkedin.com', 'https://x.com', 'https://news.ycombinator.com',
      'https://www.reddit.com', 'https://www.producthunt.com',
    ];
    const reviewedPaths = [
      '/Vansh0Sharma/scram', '/Vansh0Sharma/scram-website',
    ].map(path => 'https://github.com' + path);
    for (const [route] of Object.values(pages)) {
      if (route !== '/' && route !== '/404') {
        for (const suffix of ['', '/', '.html']) {
          reviewedPaths.push(analyticsConfig.productionOrigin + route + suffix);
        }
      }
    }
    safeReferrer = reviewedPaths.includes(document.referrer) ||
      (document.referrer === referrer.origin + '/' && allowedOrigins.includes(referrer.origin));
    if (safeReferrer) context.page_referrer = referrer.origin + '/';
  } catch { /* Unrecognized referrers are ineligible. */ }
}

function safeLocation() {
  if (!safeReferrer || !anchors.has(location.hash)) return false;
  if (page === 'error_page') return diagnosed404s.has(location.pathname) && !location.search;
  const routes = page === 'home' ? ['/', '/index.html'] : [path, path + '/', path + '.html'];
  return routes.includes(location.pathname) && (!location.search || campaign() !== null);
}

let script;
let command;
let listening = false;
let started = false;
let ready = false;
const counted = new Set();

export function preference() {
  try {
    const state = localStorage.getItem(preferenceKey);
    return state === 'accepted' || state === 'declined' ? state : 'undecided';
  } catch {
    return 'undecided';
  }
}

export function canTrack() {
  if (started && !safeLocation()) disableTag();
  return ready && preference() === 'accepted';
}

export function track(name, values = {}) {
  if (!canTrack()) return false;
  const params = eventParameters(name, values);
  if (!params) return false;
  command('event', name, { ...params, ...context, send_to: id });
  return true;
}

export function trackOnce(key, name, params) {
  if (counted.has(key) || !track(name, params)) return false;
  counted.add(key);
  return true;
}

function start() {
  if (!available || started || preference() !== 'accepted' || !safeLocation()) return;
  if (window.gtag || window.dataLayer || document.querySelector('script[src*="googletagmanager.com"]')) return;
  started = true;
  window[disabledKey] = false;
  const queue = [];
  window.dataLayer = queue;
  command = function () { queue.push(arguments); };
  window.gtag = command;
  command('consent', 'default', denied);
  command('consent', 'update', { ...denied, analytics_storage: 'granted' });
  command('js', new Date());
  command('config', id, {
    ...context, ...campaign(),
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  script.addEventListener('load', () => {
    if (!safeLocation()) disableTag();
    if (window[disabledKey] || preference() !== 'accepted') return;
    ready = true;
    const pageCategory = page === 'guide' || page === 'release' ? 'documentation' : page;
    trackOnce('page-view', 'page_view', { page_category: pageCategory });
    if (page === 'error_page') {
      trackOnce('missing', 'page_not_found', { page_category: diagnosed404s.get(location.pathname) });
    }
    document.dispatchEvent(new Event('scram:analytics-ready'));
  }, { once: true });
  script.addEventListener('error', () => stop(false), { once: true });
  document.head.append(script);
}

function disableTag() {
  ready = false;
  window[disabledKey] = true;
  script?.remove();
  if (Array.isArray(window.dataLayer)) window.dataLayer.length = 0;
}

function stop(reload) {
  if (!started) return;
  disableTag();
  // A Basic Consent Mode withdrawal sends no new consent ping. Reload into the blocked state.
  const measurementCookie = '_ga_' + id.slice(2);
  // Remove this site's accessible default cookies. HTTP-only and other scopes are outside JS control.
  for (const key of ['_ga', measurementCookie]) {
    for (const domain of ['', '; Domain=' + location.hostname]) {
      try { document.cookie = key + '=; Max-Age=0; Path=/; SameSite=Lax; Secure' + domain; } catch { /* Blocked. */ }
    }
  }
  if (reload && preference() !== 'accepted') location.reload();
}

export function setPreference(state) {
  if (!available || (state !== 'accepted' && state !== 'declined')) return false;
  try { localStorage.setItem(preferenceKey, state); }
  catch {
    if (state === 'declined') {
      try { localStorage.removeItem(preferenceKey); } catch { /* Blocked. */ }
      stop(false);
    }
    return false;
  }
  if (state === 'accepted') start();
  else stop(true);
  return true;
}

export function initializeAnalytics() {
  if (listening) return;
  listening = true;
  if (!available) return;
  const sync = () => {
    if (preference() !== 'accepted') stop(true);
    else if (started && !safeLocation()) disableTag();
    else start();
  };
  window.addEventListener('pageshow', sync);
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  window.addEventListener('storage', (event) => {
    if (event.key === preferenceKey || event.key === null) sync();
  });
  sync();
}
