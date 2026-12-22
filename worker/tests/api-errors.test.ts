import { afterEach, describe, expect, it, vi } from "vitest";

import worker from "../src/index";
import type { Env } from "../src/env";

const env: Env = {
  TRAFFIC_LOGS: { put: vi.fn(async () => undefined) } as unknown as R2Bucket,
  ORIGIN_BASE: "https://example.test/terms",
  INDEX_URL: "https://example.test/index.json",
  TAGS_URL: "https://example.test/tags.json",
  SITE_BASE: "https://ps-wiki.ning.guru",
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("API upstream failures", () => {
  it.each([
    "/v1/terms",
    "/v1/terms/example",
    "/v1/tags",
    "/v1/changes?since=2026-01-01",
  ])("returns a controlled 500 when fetching %s fails", async (path) => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network failure"); }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    const ctx = { waitUntil: vi.fn() } as unknown as ExecutionContext;
    const response = await worker.fetch(new Request(`https://api.ps-wiki.ning.guru${path}`), env, ctx);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "internal_error" });
  });
});
