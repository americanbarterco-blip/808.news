#!/usr/bin/env python3
"""Validate the HI808.news sitemap against files in the standalone application."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "application"
SITEMAP = APP / "sitemap.xml"
EXPECTED_HOST = "https://hi808.news/"

def resolve_path(url_path: str):
    relative = url_path.lstrip("/")
    if not relative:
        relative = "index.html"
    candidate = APP / relative
    if candidate.is_file():
        return candidate
    if not candidate.suffix:
        html = APP / (relative + ".html")
        if html.is_file():
            return html
        index = APP / relative / "index.html"
        if index.is_file():
            return index
    if relative.endswith("/") and (APP / relative / "index.html").is_file():
        return APP / relative / "index.html"
    return None

def main():
    if not SITEMAP.is_file():
        print("ERROR: application/sitemap.xml is missing")
        return 1
    root = ET.parse(SITEMAP).getroot()
    urls = [node.text.strip() for node in root.findall(".//{*}loc") if node.text]
    errors = []
    if not urls:
        errors.append("sitemap contains no loc URLs")
    for url in urls:
        if not url.startswith(EXPECTED_HOST):
            errors.append(f"non-808 canonical URL: {url}")
            continue
        path = url[len(EXPECTED_HOST):]
        if resolve_path(path) is None:
            errors.append(f"sitemap destination missing: {url}")
    if errors:
        for error in errors:
            print("ERROR:", error)
        return 1
    print(f"OK: {len(urls)} canonical HI808.news sitemap URLs resolve to application files")
    return 0

if __name__ == "__main__":
    sys.exit(main())
