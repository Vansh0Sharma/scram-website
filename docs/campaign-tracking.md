# Campaign attribution

Use only lowercase fixed combinations. Append each query to `https://getscram.netlify.app/`.

| Channel | Query |
|---|---|
| LinkedIn | `?utm_source=linkedin&utm_medium=social&utm_campaign=scram_launch` |
| X | `?utm_source=x&utm_medium=social&utm_campaign=scram_launch` |
| Hacker News | `?utm_source=hackernews&utm_medium=referral&utm_campaign=scram_launch` |
| Reddit | `?utm_source=reddit&utm_medium=social&utm_campaign=scram_launch` |
| Product Hunt | `?utm_source=producthunt&utm_medium=referral&utm_campaign=scram_launch` |
| GitHub | `?utm_source=github&utm_medium=referral&utm_campaign=repository` |
| Outreach | `?utm_source=outreach&utm_medium=email&utm_campaign=developer_outreach` |

The site matches exact triples and forwards approved values using campaign configuration with a sanitized page location. Never add recipient names, emails or unique identifiers. In GA4 use Traffic acquisition for session source/medium and campaign, and User acquisition for first-user attribution. Confirm approved campaign attribution through a consented, owner-authorized real-tag test.

Legitimate section anchors can be used with an approved campaign. The recorded page location remains the canonical path without the query or fragment. If an extra parameter is appended, including a campaign platform’s click ID, or a UTM key is duplicated, the whole landing document is ineligible for analytics. Navigation to a clean eligible page can resume measurement after consent, but the rejected campaign is not carried forward.
