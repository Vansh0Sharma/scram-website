import { available, canTrack, initializeAnalytics, preference, setPreference, track, trackOnce } from './analytics.js';

initializeAnalytics();
const button = document.querySelector('[data-preferences]');
const notice = document.createElement('aside');
notice.className = 'panel consent-notice';
notice.hidden = true;
notice.setAttribute('aria-labelledby', 'consent-title');
const controls = '<div class="actions"><button type="button" class="control" data-choice="accepted">Accept analytics</button><button type="button" class="control" data-choice="declined">Decline</button></div>';
const purpose = '<p class="consent-purpose">Help us understand how developers use this website. Scram itself runs locally.</p>';
const changeChoice = '<p>You can change your choice at any time.</p>';
const privacy = document.querySelector('meta[name="scram-review"], meta[name="scram-legal"]') ? '/privacy' : '/#privacy';
notice.innerHTML = '<h2 id="consent-title">Optional website analytics</h2>' + purpose + '<p><a class="under" href="' + privacy + '">Privacy and your choices</a></p>' +
  controls + '<p role="status"></p>';
const header = document.querySelector('.site-header');
header?.after(notice);
const settings = document.createElement('dialog');
settings.setAttribute('aria-labelledby', 'analytics-preferences-title');
settings.innerHTML = '<form method="dialog"><button class="control" autofocus>Close</button></form>' +
  '<h2 id="analytics-preferences-title">Analytics preferences</h2><p data-current></p>' +
  (available ? purpose + controls + changeChoice : '') + '<p><a class="under" href="' + privacy + '">Privacy</a></p><p role="status"></p>';
document.body.append(settings);
function render() {
  const state = preference();
  notice.hidden = !available || state !== 'undecided';
  settings.querySelector('[data-current]').textContent = !available ? 'Analytics is unavailable on this version of the site.'
    : state === 'accepted' ? 'Optional analytics is allowed.'
    : state === 'declined' ? 'Optional analytics is declined.' : 'Optional analytics is off until you accept.';
}
render();
if (header) {
  // Clear the notice from the reading area as visitors scroll into the page.
  const updateNotice = () => {
    notice.classList.toggle('is-away', header.getBoundingClientRect().bottom <= 0);
  };
  window.addEventListener('scroll', updateNotice, { passive: true });
  updateNotice();
}
button?.addEventListener('click', () => {
  render();
  settings.showModal();
});
window.addEventListener('pageshow', render);
window.addEventListener('storage', render);
for (const element of [notice, settings]) {
  element.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choice]')?.dataset.choice;
    if (!choice) return;
    const saved = setPreference(choice);
    element.querySelector('[role="status"]').textContent = saved ? 'Preference saved.'
      : 'Your browser could not save this choice. Analytics remains off.';
    render();
    if (saved && element === notice) button?.focus({ preventScroll: true });
  });
}

function onLink(event) {
  if (event.type === 'auxclick' && event.button !== 1) return;
  const action = event.target.closest('a[data-event]');
  if (!action) return;
  const { event: name, location: button_location, download: download_type, version: release_version,
    provider: integration_type, operatingSystem: operating_system_selection } = action.dataset;
  if (name === 'calculator_opened') trackOnce('calculator-open', name, { section_name: 'calculator' });
  else track(name, { button_location, download_type, release_version, integration_type, operating_system_selection });
}
document.addEventListener('click', onLink);
document.addEventListener('auxclick', onLink);

const watches = [['#start', 'quickstart', 'quickstart_viewed'], ['#calculator', 'calculator', 'calculator_opened']];
document.addEventListener('scram:analytics-ready', () => {
  for (const [selector, section, event] of watches) {
    const heading = document.querySelector(selector + ' h2');
    if (!heading) continue;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && trackOnce(section + '-open', event, { section_name: section })) {
        observer.disconnect();
      }
    }, { threshold: 0.75 });
    observer.observe(heading);
  }
}, { once: true });

for (const question of document.querySelectorAll('details[data-faq]')) {
  question.addEventListener('toggle', () => {
    if (question.open) track('faq_opened', { faq_id: question.dataset.faq });
  });
}
let scrollFrame;
let scrollReady = false;
const settleScroll = () => { scrollReady = false; requestAnimationFrame(() => requestAnimationFrame(() => { scrollReady = true; })); };
settleScroll();
window.addEventListener('pageshow', settleScroll);
let scrollIntent = false;
for (const name of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
  window.addEventListener(name, (event) => {
    if (name !== 'keydown' || ['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) {
      scrollIntent = canTrack();
    }
  }, { passive: true });
}
window.addEventListener('scroll', () => {
  if (!scrollReady || !scrollIntent || !canTrack() || scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null;
    const height = document.documentElement.scrollHeight;
    if (height <= innerHeight || scrollY <= 0) return;
    const reached = (scrollY + innerHeight) / height * 100;
    for (const threshold of [25, 50, 75, 90]) {
      if (reached >= threshold) trackOnce('scroll-' + threshold, 'scroll_depth', { scroll_percentage: threshold });
    }
  });
}, { passive: true });

const feedback = document.querySelector('[data-feedback]');
const outcomes = {
  installation: 'installation_confirmed',
  integration: 'integration_confirmed',
  installation_problem: 'installation_problem_reported',
};
feedback?.addEventListener('click', (event) => {
  const control = event.target.closest('button[data-outcome]');
  const category = control?.dataset.outcome;
  if (!control || control.disabled || !Object.hasOwn(outcomes, category)) return;
  const status = feedback.querySelector('[role="status"]');
  if (!track(outcomes[category], { feedback_category: category })) {
    status.textContent = 'Website feedback is unavailable without active analytics. You can still share feedback on GitHub.';
    return;
  }
  control.disabled = true;
  track('feedback_submitted', { feedback_category: category });
  status.textContent = 'Thanks. Your selection was queued for website analytics.';
});
