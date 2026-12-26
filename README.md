# Scram website

A static website for [Scram](https://github.com/Vansh0Sharma/scram) with local artwork and fonts. The demo and calculator run in the browser. Installation commands shown on the site are examples for a local terminal.

## Local development

From the repository root, run `python3 -m http.server 8080 --bind 127.0.0.1`, then open [the local homepage](http://127.0.0.1:8080/). The source can also serve under the legacy GitHub Pages project path.

## Cloudflare Pages

Use the public `pages.dev` production URL displayed in the Cloudflare Pages project's Deployments view. The build uses the project host from Cloudflare's built-in `CF_PAGES_URL`, so canonical, social, and sitemap URLs follow the actual assigned project name. `revision.txt` records the Git SHA supplied by Cloudflare.

| Setting | Value |
|---|---|
| Product | Cloudflare Pages, Free |
| Source | GitHub, `Vansh0Sharma/scram-website` only |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `bash scripts/build.sh` |
| Build output directory | `dist` |
| Custom environment variables | None |
| Automatic production deployments | Enabled |

To build the static output locally, run `bash scripts/build.sh`. It copies only public website files into `dist` and uses the reserved `scram-preview.test` host in local metadata. Use Wrangler's Pages development server to preview the Cloudflare-specific routing and headers:

```sh
npx wrangler pages dev dist --ip 127.0.0.1 --port 8785
```

## Updates and rollback

1. Edit the site on a branch and run the local build and browser checks.
2. Push through the repository's normal review process and merge into `main`. The Pages Git integration deploys the merged revision automatically.
3. Verify the deployment in the Cloudflare Pages dashboard. Compare its Git SHA with `/revision.txt`, then check the homepage, Ollama report, social image, sitemap and an unknown URL over HTTPS.
4. To roll back immediately, select a prior successful production deployment in the dashboard and use **Rollback to this deployment**. Revert the faulty Git change through the normal review process to keep the next deployment aligned with production.

## Release data and public evidence

- Check the [GitHub release list](https://api.github.com/repos/Vansh0Sharma/scram/releases) before updating the badge, install tabs, release links, and version in the homepage structured data. The website describes the published Linux v0.1.2 prerelease. Verify the archive against its published checksum before updating those links.
- Keep the metric labels and methodology aligned with the [native Linux workflow run](https://github.com/Vansh0Sharma/scram/actions/runs/51993107824) and [measurement script](https://github.com/Vansh0Sharma/scram/blob/v0.1.2/scripts/verify-linux-release.py). The [Ollama report](docs/ollama-verification.html) records its separate local experiment and reproduction commands.
- Edit the title, social description, and structured data in `index.html`, and regenerate `assets/social-preview.png` if the artwork changes. Keep the evidence page and sitemap in sync. After building, inspect the generated URLs to confirm that they point at the deployed project host.
- The exploratory Scram Cloud CTA links to a public GitHub issue. Update its destination and privacy notice together if an approved form replaces the issue.
- A later custom domain requires separate approval. Add it through **Pages → Custom domains** and follow [Cloudflare’s domain instructions](https://developers.cloudflare.com/pages/configuration/custom-domains/). Update the build's canonical URL once the new domain has been verified. Project-level `robots.txt` applies only to the host root that serves it.
