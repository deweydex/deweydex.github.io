# Moving jsaaron.com to this site

Written 5 December 2026. Until the move, jsaaron.com shows the Superhuman doc "Joshua Aaron's Webpage", and this site lives at deweydex.github.io.

## Where things stand

- jsaaron.com's DNS is managed at Squarespace Domains (the nameservers are the old Google Domains ones, `ns-cloud-d1` to `d4.googledomains.com`).
- `jsaaron.com` has three A records, 44.240.246.212, 52.27.113.22 and 44.225.108.22. They point at Superhuman's servers.
- `www.jsaaron.com` is a CNAME to `ext-cust.squarespace.com`, which shows a Squarespace "Coming Soon" page.
- Email for jsaaron.com runs through Google Workspace (the MX records). Nothing below touches them.

The repository side is done: the site no longer asks search engines to stay away, the editor's links work on any address, and `404.html` sends old links to Teaching. GitHub publishes this site from the workflow, so it needs no CNAME file; the custom domain is a setting.

## Steps

1. **Verify the domain with GitHub.** Your profile's Settings → Pages → Add a domain → `jsaaron.com`. GitHub shows a TXT record named like `_github-pages-challenge-deweydex`. Add it in Squarespace's DNS settings, then press Verify. Nothing visible changes.
2. **Pick a quiet time.** The change usually takes minutes, and at most about four hours.
3. **Set the custom domain.** In this repository's Settings → Pages → Custom domain, enter `jsaaron.com` and save. From then on deweydex.github.io redirects to jsaaron.com, which keeps showing Superhuman until step 4 takes effect. GitHub's DNS check fails at first; that is expected.
4. **Change the records at Squarespace** (domains.squarespace.com → jsaaron.com → DNS):
   - delete the three A records for `@` listed above;
   - add four A records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`;
   - add four AAAA records for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`;
   - change `www` to a CNAME for `deweydex.github.io` (if Squarespace shows it as a "Squarespace Defaults" preset, delete the preset and add the record by hand);
   - leave the MX records, the nameservers and the TXT record from step 1 alone.
5. **Turn on HTTPS.** When GitHub's Pages settings say the DNS check succeeded and the certificate is ready (usually within the hour, sometimes a day), tick Enforce HTTPS.
6. **Take the domain off Superhuman.** In the doc's publish settings, remove `jsaaron.com` as its custom domain. The doc stays at its docs.superhuman.com address.
7. **Check** `jsaaron.com`, `www.jsaaron.com` and `jsaaron.com/teaching/` on a phone. Open a page with `?edit` and paste the GitHub token again: a browser keeps the token per address, so the one saved on deweydex.github.io does not carry over.

## What else changes

- Every site under deweydex.github.io moves with it: dewlab, dewmark, E2E and the rest become jsaaron.com/dewlab and so on. GitHub redirects the old addresses, so existing links keep working.
- Links to old Superhuman pages under jsaaron.com stop working and land on `404.html`.

## Undoing it

Put the three old A records and the `www` record back at Squarespace, clear the custom domain in this repository's Pages settings, and add `jsaaron.com` back to the Superhuman doc.
