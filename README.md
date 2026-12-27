# Scram website

Static website for [Scram](https://github.com/Vansh0Sharma/scram), built for the existing [Netlify site](https://getscram.netlify.app/). The demos and calculator run in the browser.

## Build locally

```sh
SCRAM_APPROVED_LEGAL_DIR=legal bash scripts/build.sh
```

This produces `dist/` with the approved policies. The deployment keeps public analytics disabled. Use Netlify CLI in offline mode to preview extensionless routes, aliases, and custom 404s, for example `netlify dev --offline --dir dist --port 8797`. A plain file server suffices for inspecting individual HTML files.

The deployment build has no package dependencies.

## Netlify deployment and rollback

Confirm the existing site's deployment workflow with its owner. Upgrade the existing `getscram` project only after approval.

- Git integration uses the existing project's approved branch with `bash scripts/build.sh` and publish path `dist`. The build configuration is in `netlify.toml`.
- For a manual workflow, build `dist`, then use the existing project's **Deploys** page to upload that directory as a manual deploy. Creating a new site via the global Drop workflow would assign a different site address.
- Check the live canonical URLs, routes and assets after deployment. An eligible Git build records its SHA in `/revision.txt` when Netlify supplies `COMMIT_REF`. For manual uploads use the reviewed deployment manifest and the site's deploy history.
- To roll back, republish the previous approved deploy in Netlify. Revert the release commit through the existing Git review workflow if Git deploys are enabled.

## Owner verification

Review the [measurement plan](docs/analytics-measurement-plan.md) when changing instrumentation. Release links and metric claims should be checked against the tagged product release and corresponding evidence before updating. Update the canonical and social tags, sitemap, analytics origin allowlist, and Netlify site settings together if the public host changes.
