"""Optional public search or local RSS import. No credentials required."""
import json
import sys
import os
import re
from pathlib import Path
from email.utils import parsedate_to_datetime
from urllib.parse import urlencode, urlsplit, parse_qsl
from urllib.request import build_opener, HTTPRedirectHandler
from xml.etree import ElementTree as ET


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def convert(rows):
    items = []
    for title, url, date in rows:
        if not title or not url or not date:
            continue
        url = url.split("#", 1)[0]
        p = urlsplit(url)
        sensitive = r"(^|[-_])(token|key|api[-_]?key|signature|sig|auth|authorization|password|secret|credential|session|code)($|[-_])"
        if any(re.search(sensitive, k, re.I) for k, _ in parse_qsl(p.query, keep_blank_values=True)):
            continue
        if p.scheme != "https" or not p.hostname or p.username or p.password or len(url) > 1500:
            continue
        items.append(dict(title=title[:600], source=p.hostname, url=url, date=date[:10]))
    result = []
    size = 2
    for row in items[:200]:
        size += len(json.dumps(row, ensure_ascii=False).encode("utf-8")) + 2
        if size > 1000000:
            break
        result.append(row)
    return result


def parse_hits(data):
    return convert((h.get("title"), h.get("url"), h.get("created_at"))
                   for h in json.loads(data)["hits"])


def parse_feed(data):
    data = data.decode('utf-8-sig')
    if '\x00' in data or '<!DOCTYPE' in data.upper() or '<!ENTITY' in data.upper():
        raise ValueError("Unsupported feed")
    root = ET.fromstring(data)
    return convert((i.findtext("title"), i.findtext("link"),
                    parsedate_to_datetime(i.findtext("pubDate")).date().isoformat())
                   for i in root.findall("./channel/item") if i.findtext("pubDate"))


def main():
    limit = 3000000
    mode = input("Mode (rss / search): ").strip()
    if mode == "rss":
        with open(input("Local RSS 2.0 file: ").strip(), "rb") as f:
            raw = f.read(limit + 1)
        parser = parse_feed
    elif mode == "search":
        print("This sends your query and IP address to the public HN Search service.")
        query = input("Public search terms only: ").strip()
        if not query or input("Type SEND to continue: ") != "SEND":
            return
        args = urlencode(dict(query=query, tags="story", hitsPerPage=50))
        with build_opener(NoRedirect()).open(
                "https://hn.algolia.com/api/v1/search_by_date?" + args, timeout=15) as f:
            raw = f.read(limit + 1)
        parser = parse_hits
    else:
        return
    if len(raw) > limit:
        raise ValueError("Input too large")
    rows = parser(raw)
    target = input("New JSON file outside this repository: ").strip()
    output = Path(target).expanduser().resolve()
    if Path(__file__).resolve().parents[1] in output.parents or output.suffix != ".json":
        raise ValueError("Choose a new .json file outside the repository")
    with os.fdopen(os.open(output, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False)
    print(len(rows), "records. Review before importing.")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        sys.exit("Collection failed. Check network, feed format and destination. No credentials needed.")
