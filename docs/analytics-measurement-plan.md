# Scram website measurement plan

A consented website event describes a browser action, expressed intent, or a visitor's self-report. It cannot verify installation, a completed archive download, successful local execution, integration, product usage, submission of a GitHub issue, or commercial interest beyond a click.

The exact registry and finite values live in [analytics-events.js](../assets/js/analytics-events.js). All rows inherit only the approved page context and measurement routing. Example payloads list the action-specific values. The analytics module rejects unknown event names and drops unknown or invalid field values. The analytics module emits one page view and one missing-page diagnostic per eligible document lifecycle. The UI binding uses trusted fixed link attributes, one listener per input mechanism, and explicit state for counted impressions/actions. Same-user intentional repeated clicks remain eligible unless noted.

| Event | Exact trigger | Sample action payload | Meaning / key event |
|---|---|---|---|
| page_view | First tag-ready state after consent on the document | `page_category=home` | Consented view, once per lifecycle |
| github_clicked | Open a project repository link | `button_location=header` | Navigation |
| docs_opened | Open a tagged README or verification document via an instrumented link | `button_location=documentation` | Guide intent |
| release_clicked | Activate the release badge or footer release link | `button_location=header, release_version=v0.1.2` | Release interest |
| get_started_clicked | Activate a Quickstart or source-build navigation link | `button_location=hero, operating_system_selection=source` | Onboarding intent |
| quickstart_viewed | Quickstart heading becomes at least 75% visible after consent | `section_name=quickstart` | Discovery, once per document |
| quickstart_tab_selected | Explicit click or supported arrow/Home/End tab selection | `command_type=linux, operating_system_selection=linux_x86_64` | Setup choice |
| how_it_works_clicked | Activate the How it works navigation link | `button_location=header` | Navigation |
| contributors_clicked | Open the contributors link | `button_location=footer` | Community interest |
| demo_started | Start a run with Run demo, replay, scenario selection or breaker | `scenario_name=tool_loop, interaction_type=replay` | Deliberate website action |
| demo_completed | Tracked run reaches final rendered state | `scenario_name=context_size, interaction_type=scenario` | Website simulation completion |
| demo_replayed | Activate Replay | `scenario_name=tool_loop` | Replay intent, also starts a new run |
| demo_scenario_selected | Select a specific scenario | `scenario_name=node_budget` | Scenario choice |
| terminal_recording_clicked | Open the real terminal recording link | `button_location=demo` | Recording link intent |
| breaker_interacted | Activate the breaker button | `scenario_name=tool_loop` | Explicit activation only |
| linux_download_clicked | Open official Linux archive URL | `button_location=hero, download_type=linux_x86_64, release_version=v0.1.2` | Download intent / key |
| source_download_clicked | Open the published source archive link | `button_location=quickstart, download_type=source_archive, release_version=v0.1.2` | Source download intent |
| checksum_download_clicked | Open the Linux or source SHA-256 asset link | `button_location=quickstart, download_type=source_checksum, release_version=v0.1.2` | Verification interest |
| install_command_copied | Clipboard success for Linux or source instructions | `command_type=linux, release_version=v0.1.2` | Installation intent / key |
| mock_command_copied | Successful mock command copy | `command_type=mock` | Mock intent |
| integration_command_copied | Successful provider snippet copy | `command_type=ollama, integration_type=ollama` | Integration intent |
| installation_guide_clicked | Open an installation/mock tab's guide | `button_location=quickstart, command_type=linux` | Guide interest |
| ollama_guide_clicked | Open an allowlisted Ollama setup guide | `button_location=quickstart, integration_type=ollama` | Provider interest |
| openai_guide_clicked | Open the OpenAI tab's SDK guide | `button_location=quickstart, integration_type=openai` | Provider interest |
| anthropic_guide_clicked | Open the Anthropic tab's SDK guide | `button_location=quickstart, integration_type=anthropic` | Provider interest |
| sdk_guide_clicked | Open the general SDK guide | `button_location=quickstart` | SDK interest |
| calculator_opened | Explicit navigation or 75% heading visibility | `section_name=calculator` | Discovery, once per document |
| calculator_used | First user input leaving all fields valid | `section_name=calculator` | Deliberate use, once per document |
| calculator_reset | Activate the calculator reset | `section_name=calculator` | Deliberate action |
| cloud_interest_clicked | Open the exploratory Cloud GitHub issue | `button_location=community` | Cloud interest / key |
| feature_request_clicked | Open a feature issue link | `button_location=contact_page` | External intent |
| bug_report_clicked | Open a bug or support feedback issue | `button_location=feedback` | External intent |
| contact_clicked | Follow a contact route or open GitHub issues from contact | `button_location=footer` | Help interest |
| feedback_submitted | An eligible choice was queued locally | `feedback_category=installation` | Generic feedback action; exclude from outcome totals |
| installation_confirmed | Choose Successfully ran Scram | `feedback_category=installation` | Self-reported / key |
| integration_confirmed | Choose Connected my own AI agent | `feedback_category=integration` | Self-reported / key |
| installation_problem_reported | Choose Had trouble getting started | `feedback_category=installation_problem` | Self-reported |
| page_not_found | First tag-ready state on a genuine error document at an explicitly allowlisted probe route | `page_category=unknown_page` | Diagnostic, once per document |
| faq_opened | Expand a named FAQ | `faq_id=api_key` | Deliberate action |
| scroll_depth | First consented user scroll past each approved milestone | `scroll_percentage=50` | 25, 50, 75, 90 percent, once each per document |

Home state/clipboard hooks are in [app.js](../app.js), link and shared UI hooks in [consent.js](../assets/js/consent.js), consent transport and page context in [analytics.js](../assets/js/analytics.js). Replay is also a start. Canceled or replaced runs cannot complete. Clipboard code captures permission at initiation and checks it again at event dispatch. Failed copies emit nothing. Feedback allows a single outcome per document and requires consent. The generic feedback and outcome events are different counters for the same choice.

## Funnels

In Explore → Funnel exploration, set each step using Event name equals, with indirectly followed by where intermediate events are allowed. The long path is `page_view → demo_started → quickstart_viewed → installation intent → integration guide intent → installation_confirmed → cloud_interest_clicked`. In the installation step use OR conditions for `linux_download_clicked`, `install_command_copied`, and `source_download_clicked`. Use OR between the applicable provider guide events. Apply the production hostname filter when useful.

Create shorter funnels: visit → install intent; demo start → demo completion → install intent; quickstart → copy → self-reported installation; provider guide → self-reported integration; visit → Cloud interest. Open funnels admit visitors at later steps. Closed funnels start at step one. The long funnel is an exploratory sequence, not a universal onboarding journey. [Google funnel documentation](https://support.google.com/analytics/answer/9327974)

## Denominators and cadence

Use GA4 definitions of Total users, New users and Returning users for counts over the same window; they represent identifiers, not necessarily unique people. Use Sessions and Engaged sessions for GA4 session counts. Engagement rate is engaged sessions divided by sessions. For average engagement time per session, divide tracked engagement time by sessions, or use the corresponding built-in metric. Review daily, weekly and monthly in the authenticated property.

| Rate | Numerator / denominator |
|---|---|
| Demo start | Users who started a demo / consented users with a view |
| Demo completion | Users reaching completion after starting / users who started, using a sequenced funnel |
| Quickstart discovery | Users with a quickstart impression / consented users with a view |
| Download intent | Users clicking Linux or source archive / consented users with a view |
| Install intent | Users clicking Linux/source archive or copying an install command / consented users with a view |
| Self-reported install | Users reporting installation / users reaching install intent in the sequenced funnel |
| Integration interest | Users opening a provider or SDK guide / consented users with a view |
| Self-reported integration | Users reporting integration / users with guide interest in the sequenced funnel |
| Cloud interest | Users opening the interest link / consented users with a view |
| Installation problem | Users selecting the problem outcome / users providing one of the feedback outcomes |
| Missing-page | Recorded missing-page diagnostics / all recorded page views |
| Traffic source conversions | Sessions with a selected intent/outcome / measured sessions within that traffic source |

Exclude declined, blocked, privacy-suppressed, or unconsented traffic from interpretations of GA4 totals. Compare cohorts with the same filters, definition and time window. Keep intent, confirmed browser actions, and user self-reports separate. Multiple devices, ad blockers and consent choices limit coverage.
