import { canTrack, track, trackOnce } from './assets/js/analytics.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const agentNames = ['Planner', 'Researcher', 'Coder'];
const running = ['healthy', 'RUNNING', 100];
const sessionTripped = ['blocked', 'SESSION TRIPPED', 100];
const sessionRefused = ['blocked', 'BLOCKED · 429', 100];
const scenarios = [
  {
    description: 'The default threshold is 3 matching completed tool calls per node within its last 32 tool invocations in the session. The breaker opens during settlement and applies to future requests across the session.',
    steps: [
      ['MONITORING', 'healthy', running, 'Planner, researcher, and coder are running.'],
      ['MONITORING', 'healthy', ['healthy', '1 / 3 MATCHES', 33], 'Researcher’s first eligible search_docs call settles.'],
      ['REPEATED CALL', 'warning', ['warning', '2 / 3 MATCHES', 67], 'A second search_docs call with identical arguments settles.'],
      ['SETTLEMENT', 'warning', ['warning', '3 / 3 MATCHES', 100], 'The third matching call settles. The threshold is reached.'],
      ['SESSION TRIPPED', 'blocked', sessionTripped, 'Scram opens the session circuit as part of that settlement. Already admitted requests can still settle.', sessionTripped, sessionTripped],
      ['SESSION TRIPPED', 'blocked', sessionTripped, 'Planner’s next request is refused before dispatch · HTTP 429 · agent_circuit_breaker_tripped', sessionRefused, sessionTripped],
      ['SESSION TRIPPED', 'blocked', sessionTripped, 'Coder’s next request also receives HTTP 429. Further requests in this session stay blocked.', sessionRefused, sessionRefused],
    ],
  },
  {
    description: 'Measured-stop checks settled spend before dispatch. An admitted call can settle above the allowance. The node cap then blocks that node’s next request while eligible siblings continue.',
    steps: [
      ['MONITORING', 'healthy', ['healthy', 'RUNNING · $1.84 / $2.00', 92], 'Researcher has settled $1.84 against a $2.00 node allowance.'],
      ['REQUEST ADMITTED', 'healthy', ['healthy', 'ADMITTED · $1.84 / $2.00', 92], 'Scram admits the researcher’s next request based on settled usage.'],
      ['NODE LIMIT REACHED', 'warning', ['warning', 'LIMIT REACHED · $2.06 / $2.00', 100], 'The admitted request settles in full at $2.06 total.'],
      ['RESEARCHER BLOCKED', 'blocked', ['blocked', 'BLOCKED · HTTP 429', 100], 'Researcher’s next request is refused before dispatch · HTTP 429 · agent_circuit_breaker_tripped · reason: budget_limit · scope: node.'],
      ['RESEARCHER BLOCKED', 'blocked', ['blocked', 'BLOCKED · HTTP 429', 100], 'The planner’s eligible request reaches the model and succeeds · HTTP 200. The coder remains eligible in the same session.', ['healthy', 'RUNNING · HTTP 200', 100]],
    ],
  },
  {
    description: 'For this supported OpenAI text request, Scram locally tokenizes a compact JSON projection with json-v1/o200k_base. The example values are illustrative estimates. The client prunes the history and retries.',
    steps: [
      ['PREFLIGHT CHECK', 'warning', ['warning', '12,400 / 8,000 EST. TOKENS', 100], 'Scram measures the researcher’s projected input against --max-prompt-tokens 8000.'],
      ['PROMPT REJECTED', 'blocked', ['blocked', 'REJECTED · HTTP 413', 100], 'Scram refuses the prompt before dispatch · HTTP 413 · prompt_limit_exceeded.'],
      ['RETRY READY', 'warning', ['warning', '6,200 / 8,000 EST. TOKENS', 77.5], 'The client prunes its history and resubmits. The new estimate is 6,200 tokens.'],
      ['RECOVERED · HTTP 200', 'healthy', ['healthy', 'RECOVERED · HTTP 200', 77.5], 'The retry passes preflight, reaches the upstream model, and succeeds · HTTP 200.'],
    ],
  },
];

const machine = $('.machine');
const demoPanel = $('.demo-panel');
const log = $('.log');
const pause = $('#pause');
const scenarioButtons = all('#scenarios button');
const lanes = all('.signal');
const visible = new Set();
const rows = agentNames.map((name) => {
  const row = document.createElement('div');
  row.className = 'agent';
  row.innerHTML = `<b>${name}</b><span class="track" aria-hidden="true"><span></span></span><strong></strong>`;
  $('#agents').append(row);
  return row;
});

const stepDuration = 1000;
let selectedScenario = 0;
let nextStep = 0;
let timer = null;
let paused = false;
let hasStarted = false;
let trackedRun = null;
const scenarioNames = ['tool_loop', 'node_budget', 'context_size'];

function completeRun() {
  if (trackedRun && nextStep === scenarios[selectedScenario].steps.length) {
    track('demo_completed', trackedRun);
    trackedRun = null;
  }
}

function displayAgent(index, [tone, label, progress]) {
  rows[index].dataset.state = tone;
  rows[index].querySelector('.track span').style.width = `${progress}%`;
  rows[index].querySelector('strong').textContent = label;
  lanes[index].dataset.state = tone;
}

function drawStep([label, tone, researcher, event, planner, coder]) {
  const isSessionTripped = label === 'SESSION TRIPPED';
  machine.dataset.state = tone;
  machine.classList.toggle('session-tripped', isSessionTripped);
  $('#signal').textContent = label;
  demoPanel.dataset.state = tone;
  displayAgent(0, planner ?? running);
  displayAgent(1, researcher);
  displayAgent(2, coder ?? running);
  const item = document.createElement('li');
  const time = document.createElement('span');
  time.className = 'log-time';
  time.textContent = `[10:24:${13 + nextStep}]`;
  item.append(time, event);
  log.append(item);
  if (nextStep > 1) log.scrollTop = log.scrollHeight;
  if (!reducedMotion.matches) $('#announcement').textContent = event;
}

function updatePlayback() {
  const pending = hasStarted && nextStep < scenarios[selectedScenario].steps.length;
  pause.disabled = !pending;
  pause.textContent = paused && pending ? 'Resume' : 'Pause';
  machine.classList.toggle('playing', pending && !paused && visible.has(machine) && !document.hidden);
}

function schedule() {
  clearTimeout(timer);
  updatePlayback();
  if (pause.disabled || paused || !visible.size || document.hidden) return;
  timer = setTimeout(advance, stepDuration);
}

function advance() {
  drawStep(scenarios[selectedScenario].steps[nextStep++]);
  completeRun();
  schedule();
}

function finishImmediately() {
  clearTimeout(timer);
  const steps = scenarios[selectedScenario].steps;
  while (nextStep < steps.length) drawStep(steps[nextStep++]);
  completeRun();
  $('#announcement').textContent = steps.at(-1)[3];
  updatePlayback();
}

function setScenario(index, play, interaction) {
  clearTimeout(timer);
  selectedScenario = index;
  hasStarted = play;
  nextStep = 0;
  const run = { scenario_name: scenarioNames[index], interaction_type: interaction };
  trackedRun = play && track('demo_started', run) ? run : null;
  paused = false;
  log.replaceChildren();
  $('#announcement').textContent = '';
  $('#scenario-description').textContent = scenarios[index].description;
  scenarioButtons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  if (play && reducedMotion.matches) {
    finishImmediately();
  } else if (play) {
    advance();
  } else {
    displayAgent(0, running);
    displayAgent(1, running);
    displayAgent(2, running);
    const item = document.createElement('li');
    item.textContent = 'Choose a scenario or press Replay to begin.';
    log.append(item);
    updatePlayback();
  }
}

const visibility = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  schedule();
});
visibility.observe(machine);
visibility.observe(demoPanel);
document.addEventListener('visibilitychange', schedule);
reducedMotion.addEventListener('change', () => {
  if (hasStarted && reducedMotion.matches && !pause.disabled) finishImmediately();
});
scenarioButtons.forEach((button, i) => button.addEventListener('click', () => {
  track('demo_scenario_selected', { scenario_name: scenarioNames[i] });
  setScenario(i, true, 'scenario');
}));
$('#replay').addEventListener('click', () => {
  track('demo_replayed', { scenario_name: scenarioNames[selectedScenario] });
  setScenario(selectedScenario, true, 'replay');
});
machine.addEventListener('click', () => {
  $('#demo').scrollIntoView({ block: 'nearest' });
  track('breaker_interacted', { scenario_name: scenarioNames[selectedScenario] });
  setScenario(selectedScenario, true, 'breaker');
});
$('#run').addEventListener('click', () => setScenario(selectedScenario, true, 'run'));
pause.addEventListener('click', () => {
  paused = !paused;
  schedule();
});
setScenario(0, false);

const repo = 'https://github.com/Vansh0Sharma/scram';
const tag = `${repo}/blob/v0.1.2`;
const archive = 'https://github.com/Vansh0Sharma/scram/releases/download/v0.1.2/scram-0.1.2-linux-x86_64.tar.gz';
const checksum = $('#checksum').href;
const setup = [
  {
    id: 'linux',
    label: 'Linux x86_64',
    prerequisites: 'v0.1.2 preview · x86_64 Linux with glibc, curl, tar, sha256sum and install. Tested on Debian 12.15 with glibc 2.36.',
    command: [
      `curl -fLO ${archive} &&`,
      `  curl -fLO ${checksum} &&`,
      '  sha256sum -c scram-0.1.2-linux-x86_64.tar.gz.sha256 &&',
      '  tar -xzf scram-0.1.2-linux-x86_64.tar.gz &&',
      '  install -Dm755 scram-0.1.2-linux-x86_64/scram "$HOME/.local/bin/scram" &&',
      '  export PATH="$HOME/.local/bin:$PATH" &&',
      '  scram --version &&',
      '  scram --mock --tui',
    ].join('\n'),
    next: 'Run in a fresh directory. The archive is checked before extraction. Press q to exit the offline demo.',
    doc: 'README.md#quick-install-for-linux-x86_64',
    link: 'Linux installation guide',
  },
  {
    id: 'source',
    label: 'Build from source',
    prerequisites: 'Install Git, Rust, Cargo and a system linker. This checkout builds the tagged v0.1.2 preview.',
    command: [
      `git clone --branch v0.1.2 --depth 1 ${repo}.git &&`,
      '  cd scram &&',
      '  cargo install --path . --root "$HOME/.local" --locked &&',
      '  export PATH="$HOME/.local/bin:$PATH" &&',
      '  scram --version',
    ].join('\n'),
    next: 'Switch to Mock demo for an offline run. The guide also covers installation from the checksummed source archive.',
    doc: 'README.md#install-from-source-on-macos-and-other-platforms',
    link: 'Source installation guide',
  },
  {
    id: 'mock',
    label: 'Mock demo',
    prerequisites: 'Install Scram and make it available on PATH. The mock works offline without API credentials or model files.',
    command: 'scram --mock --tui',
    next: 'Watch turn 4 settle and trip the circuit, then watch the planner’s next request get blocked. Press q to quit.',
    doc: 'README.md#try-without-an-api-key',
    link: 'Mock demo guide',
  },
  {
    id: 'ollama',
    label: 'Ollama',
    prerequisites: 'Install Scram, start Ollama on loopback, and have qwen3:4b installed. The tagged SDK walkthrough uses Python 3.',
    command: [
      'ollama list',
      '# Create routes.toml from the Ollama setup guide linked below.',
      'scram serve --routes routes.toml --db local.db --headless',
    ].join('\n'),
    next: 'Send the guide’s sample request to the loopback proxy. Its pricing profile simulates spending on the local model.',
    doc: 'README.md#connect-a-local-ollama-model',
    link: 'Ollama setup guide',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    prerequisites: 'Install Scram and the OpenAI Python SDK. Start Scram with an OpenAI route named chat and configure OPENAI_API_KEY locally through your secret manager.',
    command: [
      'from openai import OpenAI',
      '',
      'client = OpenAI(',
      '    base_url="http://127.0.0.1:8080/v1",',
      '    max_retries=0,',
      '    default_headers={',
      '        "X-Agent-Session": "sdk-breaker",',
      '        "X-Agent-Node": "researcher",',
      '        "X-Scram-Upstream": "chat",',
      '    },',
      ')',
    ].join('\n'),
    next: 'Use a model allowed by your route. Remote model requests can incur charges. Use the SDK guide’s loopback fixture for a credential-free check.',
    doc: 'SDK-QUICKSTART.md#point-the-clients-at-scram',
    link: 'OpenAI SDK guide',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    prerequisites: 'Install Scram and the Anthropic Python SDK. Start Scram with an Anthropic route named messages and configure ANTHROPIC_API_KEY locally through your secret manager.',
    command: [
      'from anthropic import Anthropic',
      '',
      'client = Anthropic(',
      '    base_url="http://127.0.0.1:8080",',
      '    max_retries=0,',
      '    default_headers={',
      '        "X-Agent-Session": "sdk-breaker",',
      '        "X-Agent-Node": "planner",',
      '        "X-Scram-Upstream": "messages",',
      '    },',
      ')',
    ].join('\n'),
    next: 'Use a model allowed by your route. Remote model requests can incur charges. Use the SDK guide’s loopback fixture for a credential-free check.',
    doc: 'SDK-QUICKSTART.md#point-the-clients-at-scram',
    link: 'Anthropic SDK guide',
  },
];

const setupTabs = setup.map((entry, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = `setup-${entry.id}`;
  button.textContent = entry.label;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', 'setup-panel');
  button.addEventListener('click', () => showSetup(index, true));
  $('#setup').append(button);
  return button;
});
let selectedSetup = 0;
function showSetup(index, deliberate = false) {
  selectedSetup = index;
  const entry = setup[index];
  if (deliberate) track('quickstart_tab_selected', {
    command_type: entry.id,
    operating_system_selection: { linux: 'linux_x86_64', source: 'source' }[entry.id],
  });
  setupTabs.forEach((button, i) => {
    button.tabIndex = i === index ? 0 : -1;
    button.setAttribute('aria-selected', i === index);
  });
  $('#setup-panel').setAttribute('aria-labelledby', setupTabs[index].id);
  $('#prerequisites').textContent = entry.prerequisites;
  $('#command').textContent = entry.command;
  $('#copy-status').textContent = '';
  $('#next').textContent = entry.next;
  $('#more').href = `${tag}/${entry.doc}`;
  $('#more').textContent = `${entry.link} ↗`;
  $('#checksum').hidden = entry.id !== 'linux';
  $('#source-downloads').hidden = entry.id !== 'source';
}
$('#setup').addEventListener('keydown', (event) => {
  if (event.target.getAttribute('role') !== 'tab') return;
  const count = setupTabs.length;
  const index = {
    ArrowLeft: (selectedSetup + count - 1) % count,
    ArrowRight: (selectedSetup + 1) % count,
    Home: 0,
    End: count - 1,
  }[event.key];
  if (index === undefined) return;
  event.preventDefault();
  showSetup(index, true);
  setupTabs[index].focus();
});
$('[data-setup="source"]').addEventListener('click', () => showSetup(1, true));
showSetup(0);

$('#more').addEventListener('click', () => {
  const kind = setup[selectedSetup].id;
  const event = { ollama: 'ollama_guide_clicked', openai: 'openai_guide_clicked', anthropic: 'anthropic_guide_clicked' }[kind];
  if (event) track(event, { button_location: 'quickstart', integration_type: kind });
  else track('installation_guide_clicked', { button_location: 'quickstart', command_type: kind });
});

$('#copy').addEventListener('click', async () => {
  const index = selectedSetup;
  const consented = canTrack();
  try {
    await navigator.clipboard.writeText(setup[index].command);
    if (consented) {
      const kind = setup[index].id;
      if (kind === 'linux' || kind === 'source') track('install_command_copied', { command_type: kind, release_version: 'v0.1.2' });
      else if (kind === 'mock') track('mock_command_copied', { command_type: kind });
      else track('integration_command_copied', { command_type: kind, integration_type: kind });
    }
    if (index === selectedSetup) $('#copy-status').textContent = 'Copied to clipboard.';
  } catch {
    if (index !== selectedSetup) return;
    const range = document.createRange();
    range.selectNodeContents($('#command'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copy-status').textContent = 'Commands selected. Use your browser’s copy shortcut.';
  }
});

const costForm = $('#cost-form');
const costFields = [...costForm.querySelectorAll('input')];
const resultFields = ['#total', '#full', '#admitted', '#avoided'].map($);

// Cost is stored in whole microdollars. Rates and durations have hundredth precision.
const moneyScale = 1000000n;
function dollars(amount) {
  const whole = (amount / moneyScale).toLocaleString('en-US');
  const fraction = (amount % moneyScale).toString().padStart(6, '0');
  return `$${whole}.${fraction.replace(/0+$/, '').padEnd(2, '0')}`;
}

function updateCosts() {
  for (const input of costFields) {
    input.setAttribute('aria-invalid', !input.validity.valid);
    if (input.validity.valid) input.removeAttribute('aria-describedby');
    else input.setAttribute('aria-describedby', 'cost-error');
  }
  const invalid = costFields.find((input) => !input.validity.valid);
  const error = $('#cost-error');
  if (invalid) {
    const label = invalid.parentElement.firstChild.textContent.trim();
    error.textContent = `${label}: enter a number from ${invalid.min} to ${invalid.max} in increments of ${invalid.step}.`;
    resultFields.forEach((field) => { field.textContent = '—'; });
    $('#full-bar').style.width = '0%';
    $('#admitted-bar').style.width = '0%';
    return;
  }
  error.textContent = '';
  const [cost, rate, duration, threshold] = costFields.map((input) => input.valueAsNumber);
  const total = BigInt(Math.round(rate * 100)) * BigInt(Math.round(duration * 100)) / 10000n;
  const admitted = total < BigInt(threshold) ? total : BigInt(threshold);
  const unitCost = BigInt(Math.round(cost * Number(moneyScale)));
  const values = [total.toLocaleString('en-US'), dollars(total * unitCost), dollars(admitted * unitCost), dollars((total - admitted) * unitCost)];
  resultFields.forEach((field, i) => { field.textContent = values[i]; });
  $('#full-bar').style.width = total && unitCost ? '100%' : '0%';
  $('#admitted-bar').style.width = total && unitCost ? `${Number(admitted) / Number(total) * 100}%` : '0%';
}
costForm.addEventListener('input', () => {
  updateCosts();
  if (costFields.every((input) => input.validity.valid)) {
    trackOnce('calculator-used', 'calculator_used', { section_name: 'calculator' });
  }
});
costForm.addEventListener('reset', (event) => {
  event.preventDefault();
  track('calculator_reset', { section_name: 'calculator' });
  for (const input of costFields) input.value = input.defaultValue;
  updateCosts();
});
costForm.addEventListener('submit', (event) => event.preventDefault());
updateCosts();

$('#methodology').addEventListener('click', () => $('#method').showModal());
const menu = $('#menu');
const navigation = $('#navigation');
const smallScreen = matchMedia('(max-width: 760px)');
function synchronizeMenu() {
  menu.hidden = !smallScreen.matches;
  navigation.hidden = smallScreen.matches;
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  navigation.hidden = !navigation.hidden;
  menu.setAttribute('aria-expanded', String(!navigation.hidden));
});
navigation.addEventListener('click', (event) => {
  if (smallScreen.matches && event.target.closest('a')) synchronizeMenu();
});
$('.site-header').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && smallScreen.matches && !navigation.hidden) {
    synchronizeMenu();
    menu.focus();
  }
});
smallScreen.addEventListener('change', synchronizeMenu);
synchronizeMenu();

const ollamaPanel = $('.verification');
new IntersectionObserver(([entry], observer) => {
  if (entry.isIntersecting) {
    ollamaPanel.classList.add('seen');
    observer.disconnect();
  }
}, { threshold: 0.25 }).observe(ollamaPanel);
