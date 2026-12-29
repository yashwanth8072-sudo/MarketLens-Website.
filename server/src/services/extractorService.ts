import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import net from "node:net";

export interface ExtractionResult {
  ok: boolean;
  url?: string;
  statusCode?: number;
  pageTitle?: string | null;
  metaDescription?: string | null;
  error?: string;
  code?: string;
}

const REQUEST_TIMEOUT_MS = 7_000;
const MAX_BYTES = 1_500_000; // 1.5 MB cap to avoid downloading huge payloads
const MAX_REDIRECTS = 5;
const USER_AGENT =
  "MarketLensBot/1.0 (+https://basixeratech.example/marketlens; public-metadata-research)";

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map(Number);
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

function inCidr4(ipInt: number, base: string, prefix: number): boolean {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (ipv4ToInt(base) & mask);
}

function isRestrictedIpv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return (
    inCidr4(n, "0.0.0.0", 8) ||
    inCidr4(n, "10.0.0.0", 8) ||
    inCidr4(n, "100.64.0.0", 10) ||
    inCidr4(n, "127.0.0.0", 8) ||
    inCidr4(n, "169.254.0.0", 16) ||
    inCidr4(n, "172.16.0.0", 12) ||
    inCidr4(n, "192.0.0.0", 24) ||
    inCidr4(n, "192.0.2.0", 24) ||
    inCidr4(n, "192.168.0.0", 16) ||
    inCidr4(n, "198.18.0.0", 15) ||
    inCidr4(n, "198.51.100.0", 24) ||
    inCidr4(n, "203.0.113.0", 24) ||
    inCidr4(n, "224.0.0.0", 4) ||
    inCidr4(n, "240.0.0.0", 4)
  );
}

function isRestrictedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    return isRestrictedIpv4(ip);
  }
  if (version === 6) {
    const normalized = ip.toLowerCase();
    if (normalized === "::" || normalized === "::1") return true;
    const mappedMatch = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mappedMatch) {
      return isRestrictedIpv4(mappedMatch[1]);
    }
    const firstHextet = parseInt(normalized.split(":")[0] || "0", 16);
    if (Number.isNaN(firstHextet)) return true;
    // fc00::/7 (unique local), fe80::/10 (link-local), fec0::/10 (site-local), ff00::/8 (multicast)
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    if ((firstHextet & 0xffc0) === 0xfec0) return true;
    if ((firstHextet & 0xff00) === 0xff00) return true;
    // 2001:db8::/32 documentation
    if (normalized.startsWith("2001:db8:") || normalized.startsWith("2001:0db8:")) return true;
    return false;
  }
  return true;
}

async function isPrivateOrReservedHost(hostname: string): Promise<boolean> {
  if (!hostname) return true;
  const lowered = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (
    lowered === "localhost" ||
    lowered.endsWith(".localhost") ||
    lowered.endsWith(".local") ||
    lowered === "127.0.0.1" ||
    lowered === "::1" ||
    lowered === "0.0.0.0"
  ) {
    return true;
  }

  if (net.isIP(lowered)) {
    return isRestrictedIp(lowered);
  }

  let records: Array<{ address: string }>;
  try {
    records = await dns.lookup(lowered, { all: true, verbatim: true });
  } catch {
    return false;
  }

  if (records.length === 0) return false;
  return records.some((record) => isRestrictedIp(record.address));
}

function normalizeUrl(rawUrl: string): URL {
  let cleaned = rawUrl.trim();
  if (!cleaned) {
    throw new Error("URL cannot be empty.");
  }
  if (!cleaned.includes("://")) {
    cleaned = `https://${cleaned}`;
  }
  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    throw new Error("Please enter a valid public domain URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// public URLs are supported.");
  }
  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    throw new Error("Please enter a valid public domain URL.");
  }
  return parsed;
}

function collapseWhitespace(value: string | undefined | null): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

async function readLimitedText(response: Response): Promise<string> {
  if (!response.body) {
    return "";
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let downloaded = 0;

  while (downloaded < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    const remaining = MAX_BYTES - downloaded;
    if (value.byteLength > remaining) {
      chunks.push(value.subarray(0, remaining));
      downloaded += remaining;
      await reader.cancel().catch(() => undefined);
      break;
    }
    chunks.push(value);
    downloaded += value.byteLength;
  }

  const combined = new Uint8Array(downloaded);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const charsetMatch = contentType.match(/charset=([^\s;]+)/i);
  const charset = charsetMatch?.[1]?.replace(/["']/g, "").toLowerCase() || "utf-8";

  try {
    return new TextDecoder(charset).decode(combined);
  } catch {
    return new TextDecoder("utf-8").decode(combined);
  }
}

export async function extractWebsiteMetadata(rawUrl: string): Promise<ExtractionResult> {
  let currentUrl: URL;
  try {
    currentUrl = normalizeUrl(rawUrl);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid URL.",
      code: "INVALID_URL",
    };
  }

  let resp: Response | null = null;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (await isPrivateOrReservedHost(currentUrl.hostname)) {
      return {
        ok: false,
        error:
          hop === 0
            ? "Private, local, or reserved network addresses are not permitted."
            : "Redirect target points to a restricted network address.",
        code: "RESTRICTED_HOST",
      };
    }

    try {
      resp = await fetch(currentUrl.toString(), {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
        return {
          ok: false,
          error: "The website took too long to respond (request timed out).",
          code: "TIMEOUT",
        };
      }
      const causeCode =
        err instanceof Error && "cause" in err && typeof err.cause === "object" && err.cause !== null
          ? String((err.cause as { code?: unknown }).code ?? "")
          : "";
      if (/CERT|TLS|SSL/i.test(causeCode)) {
        return {
          ok: false,
          error: "SSL/TLS verification failed for this website.",
          code: "SSL_ERROR",
        };
      }
      return {
        ok: false,
        error: "Could not reach the website. Verify the domain is public and online.",
        code: "UNREACHABLE",
      };
    }

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get("location");
      if (!location) break;
      if (hop === MAX_REDIRECTS) {
        return {
          ok: false,
          error: "Too many redirects while reaching the website.",
          code: "TOO_MANY_REDIRECTS",
        };
      }
      try {
        currentUrl = normalizeUrl(new URL(location, currentUrl).toString());
      } catch {
        return {
          ok: false,
          error: "Website redirected to an invalid URL.",
          code: "INVALID_URL",
        };
      }
      continue;
    }

    break;
  }

  if (!resp) {
    return {
      ok: false,
      error: "Could not reach the website. Verify the domain is public and online.",
      code: "UNREACHABLE",
    };
  }

  if (resp.status === 401 || resp.status === 403 || resp.status === 407) {
    return {
      ok: false,
      error:
        `Website returned HTTP ${resp.status} (access restricted or requires authentication). ` +
        "MarketLens never bypasses access controls; please enter details manually.",
      code: "ACCESS_RESTRICTED",
      statusCode: resp.status,
    };
  }

  if (resp.status >= 400) {
    return {
      ok: false,
      error: `Website returned HTTP ${resp.status}. Please enter details manually.`,
      code: "HTTP_ERROR",
      statusCode: resp.status,
    };
  }

  const contentType = (resp.headers.get("content-type") ?? "").toLowerCase();
  if (contentType && !contentType.includes("html") && !contentType.includes("xml")) {
    return {
      ok: false,
      error: `URL does not serve an HTML page (Content-Type: ${contentType}).`,
      code: "UNSUPPORTED_CONTENT",
    };
  }

  const html = await readLimitedText(resp);
  const $ = cheerio.load(html);

  let title = collapseWhitespace($("title").first().text());
  if (!title) {
    title = collapseWhitespace($('meta[property="og:title"]').attr("content"));
  }

  let metaDescription = "";
  $("meta").each((_idx, el) => {
    if (metaDescription) return;
    const name = $(el).attr("name")?.toLowerCase();
    if (name === "description") {
      metaDescription = collapseWhitespace($(el).attr("content"));
    }
  });
  if (!metaDescription) {
    metaDescription = collapseWhitespace($('meta[property="og:description"]').attr("content"));
  }

  return {
    ok: true,
    url: currentUrl.toString(),
    statusCode: resp.status,
    pageTitle: title ? title.slice(0, 300) : null,
    metaDescription: metaDescription ? metaDescription.slice(0, 800) : null,
  };
}
