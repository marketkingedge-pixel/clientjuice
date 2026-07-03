"use client";

import { ALL_FIELDS, ClientInfo } from "@/lib/types";

const LABELS: Record<string, string> = {
  first_name: "First name",
  last_name: "Last name",
  email: "Email",
  phone: "Phone",
  company: "Company",
  job_title: "Job title",
  industry: "Industry",
  website: "Website",
  goals: "Goals",
  budget_range: "Budget range",
  timeline: "Timeline",
  notes: "Notes",
};

export default function ProgressPanel({ collected }: { collected: ClientInfo }) {
  const done = ALL_FIELDS.filter((f) => Boolean(collected[f])).length;

  return (
    <aside className="w-full lg:w-72 shrink-0">
      <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 p-5 sticky top-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-700">Onboarding Progress</h2>
          <span className="text-xs font-medium text-brand-600 bg-brand-50 rounded-full px-2 py-0.5">
            {done}/{ALL_FIELDS.length}
          </span>
        </div>
        <ul className="space-y-2">
          {ALL_FIELDS.map((field) => {
            const isDone = Boolean(collected[field]);
            return (
              <li key={field} className="flex items-center gap-2 text-sm">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    isDone
                      ? "bg-brand-500 text-white"
                      : "bg-slate-100 text-slate-400 ring-1 ring-slate-200"
                  }`}
                >
                  {isDone ? "✓" : ""}
                </span>
                <span className={isDone ? "text-slate-700" : "text-slate-400"}>
                  {LABELS[field]}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
