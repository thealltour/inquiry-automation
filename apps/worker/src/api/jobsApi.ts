import { fetchJson } from "./httpClient";
import type { PullJobsResponse, ReplyJobItem } from "../types";

export interface JobsApi {
  pullJobs(params: { agentId: string; siteType?: string; limit: number }): Promise<ReplyJobItem[]>;
  startJob(jobId: string, body: { agentId: string; startedAt?: string }): Promise<void>;
  markJobSuccess(jobId: string, body: { agentId: string; finishedAt?: string }): Promise<void>;
  markJobFail(
    jobId: string,
    body: { agentId: string; finishedAt?: string; errorMessage: string }
  ): Promise<void>;
}

export function createJobsApi(baseUrl: string): JobsApi {
  const root = baseUrl.replace(/\/$/, "");

  return {
    async pullJobs(params) {
      const q = new URLSearchParams();
      q.set("agentId", params.agentId);
      if (params.siteType !== undefined && params.siteType !== "") {
        q.set("siteType", params.siteType);
      }
      q.set("limit", String(params.limit));
      const url = `${root}/jobs/pull?${q.toString()}`;
      const data = await fetchJson<PullJobsResponse>(url, { method: "GET" });
      if (!data || typeof data !== "object" || !Array.isArray(data.items)) {
        throw new Error("pull: unexpected response shape (expected { items: [] })");
      }
      return data.items;
    },

    async startJob(jobId, body) {
      const url = `${root}/jobs/${encodeURIComponent(jobId)}/start`;
      await fetchJson<unknown>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },

    async markJobSuccess(jobId, body) {
      const url = `${root}/jobs/${encodeURIComponent(jobId)}/success`;
      await fetchJson<unknown>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },

    async markJobFail(jobId, body) {
      const url = `${root}/jobs/${encodeURIComponent(jobId)}/fail`;
      await fetchJson<unknown>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },
  };
}
