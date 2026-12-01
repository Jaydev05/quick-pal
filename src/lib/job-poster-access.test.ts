import { describe, expect, it } from "vitest";
import { canExposeJobPoster } from "@/lib/job-poster-access";

describe("public job poster access", () => {
  it("only allows posters for public jobs with an open status", () => {
    expect(canExposeJobPoster(true, "published")).toBe(true);
    expect(canExposeJobPoster(true, "hiring")).toBe(true);
    expect(canExposeJobPoster(true, "interviewing")).toBe(true);
    expect(canExposeJobPoster(false, "published")).toBe(false);
    expect(canExposeJobPoster(true, "draft")).toBe(false);
    expect(canExposeJobPoster(true, "closed")).toBe(false);
  });
});