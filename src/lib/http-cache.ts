import { NextResponse } from "next/server";
import crypto from "crypto";

/** Converts inline data:image/... URLs into lightweight, device-cacheable proxy URLs. */
export function toCachedMediaUrl(
  kind: "avatar" | "signature",
  entityId: string,
  rawUrl: string | null | undefined,
  updatedAt?: Date | null
): string {
  if (!rawUrl) return "";
  if (!rawUrl.startsWith("data:")) return rawUrl;
  const version = updatedAt ? updatedAt.getTime() : 1;
  return kind === "avatar"
    ? `/api/admins/${entityId}/avatar?v=${version}`
    : `/api/branches/${entityId}/signature?v=${version}`;
}

/** Detects whether an incoming URL is already a proxy URL so PUT won't overwrite stored image bytes. */
export function isCachedMediaProxyUrl(
  url: unknown,
  kind: "avatar" | "signature"
): boolean {
  if (typeof url !== "string") return false;
  return kind === "avatar"
    ? url.startsWith("/api/admins/") && url.includes("/avatar")
    : url.startsWith("/api/branches/") && url.includes("/signature");
}

/**
 * Returns JSON response with a strong ETag header and handles conditional
 * `If-None-Match` requests by returning 304 Not Modified (0 bytes body)
 * so client devices don't re-download unchanged payloads.
 */
export function jsonWithETag(req: Request, data: unknown) {
  const body = JSON.stringify(data);
  const etag = `"${crypto.createHash("sha1").update(body).digest("hex")}"`;

  const ifNoneMatch = req.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch.replace(/^W\//, "") === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "private, no-cache, must-revalidate",
      },
    });
  }

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ETag: etag,
      "Cache-Control": "private, no-cache, must-revalidate",
    },
  });
}

/**
 * Serves a `data:image/...;base64,...` string as cacheable binary image bytes
 * with ETag and immutable Cache-Control when a `?v=` version query param is used.
 */
export function serveDataUrlImage(
  req: Request,
  dataUrl: string | null | undefined,
  versionTag: string
) {
  if (!dataUrl) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (!dataUrl.startsWith("data:")) {
    return NextResponse.redirect(new URL(dataUrl, req.url));
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+)(?:;[^,]*)?;base64,([\s\S]+)$/);
  if (!match) {
    return new NextResponse("Invalid Image", { status: 400 });
  }

  const etag = `"${versionTag}"`;
  const hasVersionParam = Boolean(new URL(req.url).searchParams.get("v"));
  const cacheControl = hasVersionParam
    ? "private, max-age=31536000, immutable"
    : "private, max-age=3600, stale-while-revalidate=86400";

  const ifNoneMatch = req.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch.replace(/^W\//, "") === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": cacheControl,
      },
    });
  }

  const buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  const headers: Record<string, string> = {
    "Content-Type": match[1],
    ETag: etag,
    "Cache-Control": cacheControl,
    "Content-Length": String(buffer.length),
    "X-Content-Type-Options": "nosniff",
  };
  if (match[1].toLowerCase() === "image/svg+xml") {
    headers["Content-Security-Policy"] = "sandbox";
  }
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers,
  });
}
