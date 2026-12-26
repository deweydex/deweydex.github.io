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
import urllib.error
import urllib.parse
import urllib.request

SITE = "deweydex.github.io"
TOOLS = ["dewlab", "dewcode", "dewmark", "dewmath", "dewnote", "dewsharp", "dewstack"]
REDIRECTS = (301, 302, 303, 307, 308)


class DontFollow(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


opener = urllib.request.build_opener(DontFollow)


def fetch(url):
    """One request with no redirect followed: (status, Location header, body)."""
    request = urllib.request.Request(url, headers={"User-Agent": "deweydex-site-check"})
    try:
        with opener.open(request, timeout=30) as response:
            return response.status, None, response.read(300_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as error:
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


def lands_on(start, path, text=None):
    """The address should end at `path` on the site with a 200, optionally showing `text`."""
    def run():
        status, final, body = follow(start)
        where = urllib.parse.urlsplit(final)
        # Squarespace forwards jsaaron.com to "http://deweydex.github.io" with no final slash.
        if status != 200 or where.hostname != SITE or (where.path or "/") != path:
            raise AssertionError(f"ended at {final} with status {status}")
        if text and text not in body:
            raise AssertionError(f"{final} does not show '{text}'")
        return f"ends at {final}"
    return run


def mail_records():
    url = "https://dns.google/resolve?name=jsaaron.com&type=MX"
    with urllib.request.urlopen(url, timeout=30) as response:
        answer = json.load(response).get("Answer", [])
    names = [record["data"] for record in answer]
    if not any("aspmx.l.google.com" in name for name in names):
        raise AssertionError(f"MX records are {names or 'missing'}")
    return f"{len(names)} Google mail servers"


CHECKS = [
    ("The site's front page", lands_on(f"https://{SITE}/", "/", "Joshua Aaron")),
    ("The Teaching page", lands_on(f"https://{SITE}/teaching/", "/teaching/")),
    *[(f"{tool} at its own address", lands_on(f"https://{SITE}/{tool}/", f"/{tool}/")) for tool in TOOLS],
    ("https://jsaaron.com forwards", lands_on("https://jsaaron.com/", "/")),
    ("https://www.jsaaron.com forwards", lands_on("https://www.jsaaron.com/", "/")),
    ("http://jsaaron.com forwards", lands_on("http://jsaaron.com/", "/")),
    ("jsaaron.com keeps the path", lands_on("https://jsaaron.com/teaching/", "/teaching/")),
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
