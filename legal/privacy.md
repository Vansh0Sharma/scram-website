# Scram website privacy

Published 28 December 2026.

Scram is maintained by Vansh Sharma. This policy covers the website at [getscram.netlify.app](https://getscram.netlify.app/).

## Website hosting

The site uses Netlify Free. Netlify processes request information such as IP addresses and requested pages to deliver and operate the site. The public site currently does not load Netlify Real User Monitoring. Netlify also injects a script for its public hosting badge. These services operate independently of the website’s optional Google Analytics and its preferences. See [Netlify’s privacy notice](https://www.netlify.com/privacy/) for its practices. The website demo and calculator run in your browser.

## Optional Google Analytics 4

When website analytics is available, the Google tag loads and sends data only after you choose **Accept analytics**. Scram uses standard Google Analytics 4 to understand how people find the site and use its guides and features. It measures eligible page visits, selected interactions, and voluntary feedback choices. Analytics can receive sanitized page locations and referrers, approved campaign categories, and browser and device information. Scram excludes arbitrary query parameters, calculator inputs, clipboard contents, and GitHub issue drafts from its analytics events.

Google Analytics can set analytics cookies such as `_ga` and `_ga_CH22YPTSZ3` after acceptance to distinguish browsers and sessions. Scram stores your analytics choice in your browser’s local storage. The selected GA4 event-level retention setting is two months. Google’s aggregate reports and other Google or Netlify data are subject to their own retention rules.

## Changing your choice

Open **Analytics preferences** in the footer to decline analytics or withdraw acceptance. Withdrawal stops future Google Analytics collection by this website and removes accessible Google Analytics cookies where possible. Data Google already received may remain. Contact the maintainer with deletion questions. The ability to locate or delete past records depends on the data available and the controls provided by the service.

## Running Scram

The Rust executable contains no website analytics. Scram can record telemetry locally in a SQLite database and can optionally run semantic inference on your machine using local model assets. Model requests forwarded to your configured upstream provider are processed under that provider’s policies. Review those policies before sending sensitive data.

## Contact

Email [openrustdev@gmail.com](mailto:openrustdev@gmail.com) for privacy questions. GitHub issues and feature requests are public. Keep credentials and other private information out of public posts.
