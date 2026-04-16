export type Draft = {
  id: string;
  inquiryId: string;
  siteType: string;
  replyText: string;
  createdBy: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  previewText: string;
};
