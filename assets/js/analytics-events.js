const locations = 'header hero demo quickstart features calculator feedback community footer contact_page documentation error_page'.split(' ');
const scenarios = ['tool_loop', 'node_budget', 'context_size'];
const providers = ['ollama', 'openai', 'anthropic'];
const setup = ['linux', 'source', 'mock', ...providers];
const feedback = ['installation', 'integration', 'installation_problem'];
const category = ['home', 'documentation', 'contact', 'privacy', 'terms', 'error_page'];
const missing = ['unknown_page', 'missing_documentation', 'missing_resource_reference', 'legacy_route'];
const fields = {
  button_location: locations,
  scenario_name: scenarios,
  integration_type: providers,
  operating_system_selection: ['linux_x86_64', 'source'],
  section_name: ['quickstart', 'calculator'],
  download_type: ['linux_x86_64', 'source_archive', 'linux_checksum', 'source_checksum'],
  command_type: setup,
  release_version: ['v0.1.2'],
  feedback_category: feedback,
  faq_id: ['free', 'api_key', 'providers', 'spending', 'prompt_privacy', 'semantic_loops', 'frameworks'],
  scroll_percentage: [25, 50, 75, 90],
  page_category: [...category, ...missing],
  interaction_type: ['run', 'replay', 'scenario', 'breaker'],
};

export const eventRegistry = Object.freeze({
  page_view: ['page_category'],
  github_clicked: ['button_location'],
  docs_opened: ['button_location'],
  release_clicked: ['button_location', 'release_version'],
  get_started_clicked: ['button_location', 'operating_system_selection'],
  quickstart_viewed: ['section_name'],
  quickstart_tab_selected: ['command_type', 'operating_system_selection'],
  how_it_works_clicked: ['button_location'],
  contributors_clicked: ['button_location'],
  demo_started: ['scenario_name', 'interaction_type'],
  demo_completed: ['scenario_name', 'interaction_type'],
  demo_replayed: ['scenario_name'],
  demo_scenario_selected: ['scenario_name'],
  terminal_recording_clicked: ['button_location'],
  breaker_interacted: ['scenario_name'],
  linux_download_clicked: ['button_location', 'download_type', 'release_version'],
  source_download_clicked: ['button_location', 'download_type', 'release_version'],
  checksum_download_clicked: ['button_location', 'download_type', 'release_version'],
  install_command_copied: ['command_type', 'release_version'],
  mock_command_copied: ['command_type'],
  integration_command_copied: ['command_type', 'integration_type'],
  installation_guide_clicked: ['button_location', 'command_type'],
  ollama_guide_clicked: ['button_location', 'integration_type'],
  openai_guide_clicked: ['button_location', 'integration_type'],
  anthropic_guide_clicked: ['button_location', 'integration_type'],
  sdk_guide_clicked: ['button_location', 'integration_type'],
  calculator_opened: ['section_name'],
  calculator_used: ['section_name'],
  calculator_reset: ['section_name'],
  cloud_interest_clicked: ['button_location'],
  feature_request_clicked: ['button_location'],
  bug_report_clicked: ['button_location'],
  contact_clicked: ['button_location'],
  feedback_submitted: ['feedback_category'],
  installation_confirmed: ['feedback_category'],
  integration_confirmed: ['feedback_category'],
  installation_problem_reported: ['feedback_category'],
  page_not_found: ['page_category'],
  faq_opened: ['faq_id'],
  scroll_depth: ['scroll_percentage'],
});

export function eventParameters(name, values) {
  if (!Object.hasOwn(eventRegistry, name)) return null;
  const allowed = {};
  for (const field of eventRegistry[name]) {
    if (fields[field].includes(values[field])) allowed[field] = values[field];
  }
  return allowed;
}
