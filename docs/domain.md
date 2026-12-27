# jsaaron.com

Written 26 December 2026. The site lives at https://deweydex.github.io/. jsaaron.com forwards to it through Squarespace's domain forwarding. jsaaron.com is not set as a custom domain on GitHub.

## Why forwarding and not a custom domain

A custom domain on this repository moves every site on the account with it. This repository is named `deweydex.github.io`, so GitHub treats it as the account's main site, and dewlab, dewcode, dewmark, dewsharp, dewstack and the rest would become jsaaron.com/dewlab and so on. Browsers keep saved data separately for each address, and several of those tools keep students' notes, projects, drafts and exam state in the browser. That work would be left behind at the old address. Forwarding leaves every address as it is.

jsaaron.com was briefly set as a custom domain on 26 December and then removed for this reason.

## The forwarding rule

In Squarespace Domains → jsaaron.com → Website → Domain forwarding, one rule:

- subdomains `@` and `www`;
- destination `https://deweydex.github.io`, with the `https://` typed in. Without it Squarespace forwards to `http://deweydex.github.io`, and GitHub does not move visitors on to https (see "Checking it");
- Temporary Redirect (302), so that browsers do not remember it for good if jsaaron.com is ever pointed somewhere else;
- path forwarding set to Forward path, so `jsaaron.com/teaching/` lands on `deweydex.github.io/teaching/`. Links to old Superhuman pages land on the site's `404.html`, which points to Teaching;
- no SSL setting to change: Squarespace makes and renews the certificate itself.

Squarespace will not let you edit DNS records while forwarding is on. To change a record, for example for email, remove the rule, make the change and add the rule again.

## The DNS records

Squarespace manages the records for `@` and `www` itself while forwarding is on. Leave the rest alone:

- the five MX records for Google Workspace and the `google._domainkey` TXT record, which carry and sign email;
- the CNAMEs pointing at `ghs.googlehosted.com` (`calendar`, `docs`, `drive`, `mail` and the others) and `m3ma7l2u7n7b`, which come from Google Workspace;
- the `emzd2tfzzw9enz72jpcr` CNAME to `verify.squarespace.com`, which proves the domain is yours to Squarespace.

The `_coda` TXT record is left over from the Superhuman doc and can be deleted.

## DNSSEC

DNSSEC was switched off in Squarespace on 26 December. It had been turned on in the Google Domains days, and its signatures no longer matched the record the .com registry held, so lookups of jsaaron.com failed at random. It can be switched on again in Squarespace's DNS settings now that forwarding works.

DNSSEC was on again by the evening of 26 December, and correctly: the DS record at the .com registry matches the key the zone is signed with. Switching it off and on is what leaves resolvers with answers that disagree, so leave it as it is. If a change to the records seems slow to reach people, Google's public DNS has a page to clear its copy of a name: https://developers.google.com/speed/public-dns/cache (one record type at a time: A for `jsaaron.com`, CNAME and A for `www.jsaaron.com`).

## Checking it

`jsaaron.com`, `www.jsaaron.com` and `jsaaron.com/teaching/` should all land on the matching page at https://deweydex.github.io, whether they start on http or https. GitHub greys out "Enforce HTTPS" for a github.io address, because it is meant to be always on there. Since the custom domain was removed on 26 December, though, this site has been served over plain http with no redirect, while dewlab and the other project sites still redirect to https. That is why the forwarding destination carries `https://`. Someone with admin rights to the repository can set GitHub's flag through the API, for example with the GitHub CLI: `gh api -X PUT repos/deweydex/deweydex.github.io/pages -F https_enforced=true`. The certificate for `https://jsaaron.com` comes from Squarespace, which makes and renews it itself; the first one arrived on 26 December, about an hour after forwarding was set up.

`tools/check_site.py` checks all of this: the site's front page and Teaching page, dewlab, dewmark, dewmath, dewnote, dewsharp and dewstack at their own addresses, dewcode sending visitors on to https://dewcode.ie (its own domain, set in the dewcode repository), dewcode.ie and www.dewcode.ie answering over https, dewlab.ie and www.dewlab.ie forwarding to dewlab over http and https, jsaaron.com forwarding over http and https with and without `www`, the path being kept, Google's and Cloudflare's public DNS giving the same addresses for jsaaron.com and www (Google is asked four times, because its caches can disagree), and the Google mail records. Every address must end on https. A "too many requests" answer is retried after a pause rather than counted as a failure. The "Check the site" workflow (`.github/workflows/check-site.yml`) runs it at 06:17 and 18:17 UTC every day. When a check fails, the run fails, GitHub sends an email, and the run's page lists which check failed and where the address ended up. To run it by hand, open the Actions tab, choose "Check the site" and press "Run workflow". GitHub pauses scheduled workflows in a repository that has had no commits for 60 days; the Actions tab then offers to turn it back on.

## dewcode.ie and dewlab.ie

Both are registered with Hosting Ireland, whose nameservers (`ns1.webhostingireland.ie` and the rest) hold their DNS.

- **dewcode.ie** is dewcode's own address. Its four A records point at GitHub (`185.199.108.153` to `185.199.111.153`), `www` is a CNAME to `deweydex.github.io`, and `dewcode.ie` is the custom domain in the dewcode repository's Pages settings. GitHub makes the https certificate; until it does, https://dewcode.ie shows a certificate warning. If none has arrived a day after the domain was saved, clear the custom domain in dewcode's Settings → Pages, save, enter it again, and tick Enforce HTTPS once GitHub offers it. `gh api repos/deweydex/dewcode/pages` shows the certificate's state. Work saved in the browser at deweydex.github.io/dewcode stays at that address.
- **dewlab.ie** forwards to https://deweydex.github.io/dewlab/ through Hosting Ireland's forwarding (its A record is Hosting Ireland's forwarder, `185.43.232.251`), so dewlab and the notes students keep in the browser stay at their github.io address. On 26 December the forwarding dropped the rest of the address (dewlab.ie/topic_editor/ landed on dewlab's front page).

## Making jsaaron.com the site's own address instead

If the site should one day live at jsaaron.com itself, rename this repository first (for example to `jsaaron.com`), so that it stops being the account's main site and the other tools stay at deweydex.github.io. Then remove the forwarding rule, add GitHub's four A records (`185.199.108.153` to `185.199.111.153`), its four AAAA records (`2606:50c0:8000::153` to `2606:50c0:8003::153`) and a `www` CNAME to `deweydex.github.io`, enter `jsaaron.com` as the custom domain in the renamed repository's Pages settings, change `repo` in `public/edit/edit.json` to the new name, and tick Enforce HTTPS once GitHub offers it.
