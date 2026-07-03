export interface ClientInfo {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  company?: string;
  job_title?: string;
  industry?: string;
  website?: string;
  goals?: string;
  budget_range?: string;
  timeline?: string;
  notes?: string;
}

export const REQUIRED_FIELDS: (keyof ClientInfo)[] = [
  "first_name",
  "last_name",
  "email",
];

export const ALL_FIELDS: (keyof ClientInfo)[] = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "company",
  "job_title",
  "industry",
  "website",
  "goals",
  "budget_range",
  "timeline",
  "notes",
];

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface SubmitResult {
  success: boolean;
  contactId?: string;
  recordUrl?: string;
  error?: string;
}
