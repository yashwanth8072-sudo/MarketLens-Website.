#!/usr/bin/env python3
"""
MarketLens Public Website Metadata Extractor
Uses requests + BeautifulSoup to retrieve publicly accessible <title> and
<meta name="description"> metadata without bypassing logins, paywalls, or
access controls.
"""

import ipaddress
import json
import socket
import sys
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup

REQUEST_TIMEOUT_SECONDS = 7
MAX_BYTES = 1_500_000  # 1.5 MB cap to avoid downloading huge payloads
USER_AGENT = (
    "MarketLensBot/1.0 (+https://basixeratech.example/marketlens; "
    "public-metadata-research)"
)


def is_private_or_reserved_ip(hostname: str) -> bool:
    """Block localhost, link-local, and private network addresses (SSRF guard)."""
    if not hostname:
        return True
    lowered = hostname.lower().strip(".")
    if lowered in {"localhost", "127.0.0.1", "::1", "0.0.0.0"}:
        return True
    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror:
        return False

    for info in infos:
        ip_str = info[4][0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
                or ip_obj.is_unspecified
            ):
                return True
        except ValueError:
            return True
    return False


def normalize_url(raw_url: str) -> str:
    cleaned = raw_url.strip()
    if not cleaned:
        raise ValueError("URL cannot be empty.")
    if "://" not in cleaned:
        cleaned = f"https://{cleaned}"
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only http:// and https:// public URLs are supported.")
    if not parsed.netloc or "." not in parsed.netloc:
        raise ValueError("Please enter a valid public domain URL.")
    return cleaned


def extract_metadata(raw_url: str) -> dict:
    try:
        url = normalize_url(raw_url)
    except ValueError as exc:
        return {"ok": False, "error": str(exc), "code": "INVALID_URL"}

    parsed = urlparse(url)
    hostname = parsed.hostname or ""
    if is_private_or_reserved_ip(hostname):
        return {
            "ok": False,
            "error": "Private, local, or reserved network addresses are not permitted.",
            "code": "RESTRICTED_HOST",
        }

    try:
        resp = requests.get(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml",
                "Accept-Language": "en-US,en;q=0.9",
            },
            timeout=REQUEST_TIMEOUT_SECONDS,
            allow_redirects=True,
            stream=True,
        )
    except requests.exceptions.Timeout:
        return {
            "ok": False,
            "error": "The website took too long to respond (request timed out).",
            "code": "TIMEOUT",
        }
    except requests.exceptions.SSLError:
        return {
            "ok": False,
            "error": "SSL/TLS verification failed for this website.",
            "code": "SSL_ERROR",
        }
    except requests.exceptions.RequestException:
        return {
            "ok": False,
            "error": "Could not reach the website. Verify the domain is public and online.",
            "code": "UNREACHABLE",
        }

    # Respect redirects safely: check final host is still public
    final_host = urlparse(resp.url).hostname or ""
    if is_private_or_reserved_ip(final_host):
        return {
            "ok": False,
            "error": "Redirect target points to a restricted network address.",
            "code": "RESTRICTED_HOST",
        }

    if resp.status_code in {401, 403, 407}:
        return {
            "ok": False,
            "error": (
                f"Website returned HTTP {resp.status_code} (access restricted or "
                "requires authentication). MarketLens never bypasses access controls; "
                "please enter details manually."
            ),
            "code": "ACCESS_RESTRICTED",
            "statusCode": resp.status_code,
        }

    if resp.status_code >= 400:
        return {
            "ok": False,
            "error": f"Website returned HTTP {resp.status_code}. Please enter details manually.",
            "code": "HTTP_ERROR",
            "statusCode": resp.status_code,
        }

    content_type = (resp.headers.get("Content-Type") or "").lower()
    if "html" not in content_type and "xml" not in content_type and content_type != "":
        return {
            "ok": False,
            "error": f"URL does not serve an HTML page (Content-Type: {content_type}).",
            "code": "UNSUPPORTED_CONTENT",
        }

    chunks = []
    downloaded = 0
    for chunk in resp.iter_content(chunk_size=16384):
        if not chunk:
            continue
        chunks.append(chunk)
        downloaded += len(chunk)
        if downloaded >= MAX_BYTES:
            break

    raw_bytes = b"".join(chunks)
    encoding = resp.encoding or "utf-8"
    html = raw_bytes.decode(encoding, errors="replace")

    soup = BeautifulSoup(html, "html.parser")

    title = ""
    if soup.title and soup.title.string:
        title = " ".join(soup.title.string.split())
    if not title:
        og_title = soup.find("meta", attrs={"property": "og:title"})
        if og_title and og_title.get("content"):
            title = " ".join(str(og_title["content"]).split())

    meta_description = ""
    desc_tag = soup.find("meta", attrs={"name": lambda v: v and v.lower() == "description"})
    if desc_tag and desc_tag.get("content"):
        meta_description = " ".join(str(desc_tag["content"]).split())
    if not meta_description:
        og_desc = soup.find("meta", attrs={"property": "og:description"})
        if og_desc and og_desc.get("content"):
            meta_description = " ".join(str(og_desc["content"]).split())

    return {
        "ok": True,
        "url": resp.url,
        "statusCode": resp.status_code,
        "pageTitle": title[:300] if title else None,
        "metaDescription": meta_description[:800] if meta_description else None,
    }


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else ""
    result = extract_metadata(target)
    print(json.dumps(result))
