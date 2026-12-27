#!/usr/bin/env python3
"""Check that the site, the tools beside it and jsaaron.com's forwarding all work.

Every address is fetched the way a browser would, certificates included, and each
redirect is followed by hand so the check can say where it ended up. The script
prints one line per check and exits with 1 if any check failed, which makes the
"Check the site" workflow fail and GitHub send an email.

Run it from anywhere with: python3 tools/check_site.py
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SITE = "deweydex.github.io"
TOOLS = ["dewlab", "dewcode", "dewmark", "dewmath", "dewnote", "dewsharp", "dewstack"]
# Tools that have their own domain: the github.io address should send visitors there, over https.
OWN_DOMAIN = {"dewcode": "dewcode.ie"}
REDIRECTS = (301, 302, 303, 307, 308)


class DontFollow(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


opener = urllib.request.build_opener(DontFollow)


def fetch(url, tries=3):
    """One request with no redirect followed: (status, Location header, body).
    "Too many requests" (429) means the host is pacing us, not that it is down, so wait and ask again."""
    request = urllib.request.Request(url, headers={"User-Agent": "deweydex-site-check"})
    for attempt in range(tries):
        try:
            with opener.open(request, timeout=30) as response:
                return response.status, None, response.read(300_000).decode("utf-8", "replace")
        except urllib.error.HTTPError as error:
            if error.code == 429 and attempt < tries - 1:
                time.sleep(30 * (attempt + 1))
                continue
            return error.code, error.headers.get("Location"), ""


def follow(url, hops=6):
    """Follow redirects by hand, checking the certificate at every https stop."""
    for _ in range(hops):
        status, location, body = fetch(url)
        if status in REDIRECTS and location:
            url = urllib.parse.urljoin(url, location)
            continue
        return status, url, body
    raise RuntimeError(f"more than {hops} redirects, last at {url}")


def lands_on(start, path, text=None, host=SITE):
    """The address should end at https://`host``path` with a 200, optionally showing `text`."""
    def run():
        status, final, body = follow(start)
        where = urllib.parse.urlsplit(final)
        # Squarespace forwards jsaaron.com to "http://deweydex.github.io" with no final slash;
        # GitHub then sends that on to https.
        if status != 200 or where.scheme != "https" or where.hostname != host or (where.path or "/") != path:
            raise AssertionError(f"ended at {final} with status {status}")
        if text and text not in body:
            raise AssertionError(f"{final} does not show '{text}'")
        return f"ends at {final}"
    return run


def mail_records():
    url = "https://dns.google/resolve?name=jsaaron.com&type=MX"
    for attempt in range(3):   # a public resolver can drop an answer now and then
        with urllib.request.urlopen(url, timeout=30) as response:
            answer = json.load(response).get("Answer", [])
        if answer:
            break
        time.sleep(10)
    names = [record["data"] for record in answer]
    if not any("aspmx.l.google.com" in name for name in names):
        raise AssertionError(f"MX records are {names or 'missing'}")
    return f"{len(names)} Google mail servers"


def resolvers_agree(name):
    """Google's and Cloudflare's public DNS should give the same addresses for `name`, every time.
    Google answers from many caches, so it is asked several times. A "server failure" there, or a
    cache still holding old addresses, is what visitors whose devices use 8.8.8.8 run into."""
    def addresses(url, headers={}):
        request = urllib.request.Request(url, headers={"User-Agent": "deweydex-site-check", **headers})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.load(response)
        if data.get("Status") != 0:
            raise AssertionError(f"{urllib.parse.urlsplit(url).hostname} says 'server failure' for {name} (DNS status {data.get('Status')})")
        return frozenset(a["data"] for a in data.get("Answer", []) if a["type"] == 1)
    def run():
        cloudflare = addresses(f"https://cloudflare-dns.com/dns-query?name={name}&type=A", {"accept": "application/dns-json"})
        google = {addresses(f"https://dns.google/resolve?name={name}&type=A") for _ in range(4)}
        if not cloudflare or google != {cloudflare}:
            raise AssertionError(f"Cloudflare gives {sorted(cloudflare)}, Google gives {[sorted(g) for g in google]}")
        return f"both give {', '.join(sorted(cloudflare))}"
    return run


CHECKS = [
    ("The site's front page", lands_on(f"https://{SITE}/", "/", "Joshua Aaron")),
    ("The Teaching page", lands_on(f"https://{SITE}/teaching/", "/teaching/")),
    *[(f"{tool} at its own address", lands_on(f"https://{SITE}/{tool}/", f"/{tool}/")) for tool in TOOLS if tool not in OWN_DOMAIN],
    *[(f"{tool} sends visitors to https://{host}", lands_on(f"https://{SITE}/{tool}/", "/", host=host)) for tool, host in OWN_DOMAIN.items()],
    ("https://dewcode.ie serves dewcode", lands_on("https://dewcode.ie/", "/", host="dewcode.ie")),
    ("https://www.dewcode.ie goes to dewcode.ie", lands_on("https://www.dewcode.ie/", "/", host="dewcode.ie")),
    # dewlab.ie forwards to dewlab's github.io address through Hosting Ireland, so saved work stays put.
    ("https://dewlab.ie forwards to dewlab", lands_on("https://dewlab.ie/", "/dewlab/")),
    ("https://www.dewlab.ie forwards to dewlab", lands_on("https://www.dewlab.ie/", "/dewlab/")),
    ("http://dewlab.ie forwards to dewlab", lands_on("http://dewlab.ie/", "/dewlab/")),
    ("https://jsaaron.com forwards", lands_on("https://jsaaron.com/", "/")),
    ("https://www.jsaaron.com forwards", lands_on("https://www.jsaaron.com/", "/")),
    ("http://jsaaron.com forwards", lands_on("http://jsaaron.com/", "/")),
    ("jsaaron.com keeps the path", lands_on("https://jsaaron.com/teaching/", "/teaching/")),
    ("jsaaron.com: Google and Cloudflare DNS agree", resolvers_agree("jsaaron.com")),
    ("www.jsaaron.com: Google and Cloudflare DNS agree", resolvers_agree("www.jsaaron.com")),
    ("Email records for jsaaron.com", mail_records),
]


def main():
    results = []
    for name, check in CHECKS:
        try:
            results.append((True, name, check()))
        except Exception as error:  # a certificate problem arrives here as a URLError
            results.append((False, name, f"{type(error).__name__}: {error}"))

    for ok, name, detail in results:
        print(f"{'PASS' if ok else 'FAIL'}  {name}: {detail}")

    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as out:
            out.write("| | Check | Result |\n|---|---|---|\n")
            for ok, name, detail in results:
                out.write(f"| {'✅' if ok else '❌'} | {name} | {detail.replace('|', '/')} |\n")

    failed = [name for ok, name, _ in results if not ok]
    print(f"\n{len(results) - len(failed)} of {len(results)} checks passed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
