export const queryKeys = {
  inquiries: {
    all: () => ["inquiries"] as const,
    list: (runtimeBaseURL: string) => ["inquiries", runtimeBaseURL] as const,
    detailAll: () => ["inquiry"] as const,
    detail: (runtimeBaseURL: string, inquiryId: string) =>
      ["inquiry", runtimeBaseURL, inquiryId] as const,
    drafts: (runtimeBaseURL: string, inquiryId: string) =>
      ["inquiry", runtimeBaseURL, inquiryId, "drafts"] as const,
  },
  jobs: {
    all: () => ["jobs"] as const,
    detail: (runtimeBaseURL: string, jobId: string) => ["jobs", runtimeBaseURL, jobId] as const,
  },
  health: {
    all: () => ["health"] as const,
    detail: (runtimeBaseURL: string) => ["health", runtimeBaseURL] as const,
  },
};
