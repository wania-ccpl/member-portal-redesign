/* Pure claim-screen rules (no React): the status flow, document groups, upload checks, the new-claim form. */
import { z } from "zod";
import type {
  Claim,
  ClaimDocument,
  ClaimKind,
  ClaimStatus,
  ISODate,
} from "@/api/types";
import { STATUS_ORDER } from "@/lib/claim-status";
import { errorsOf } from "@/lib/validation";

// ------------------------------------------------------------------------------------------ status flow

export type StepState = "done" | "cur" | "todo";

/**
 * Prototype V.claim flow: every status in progress order (a pre-approval has no Paid step), minus the ones this
 * claim skips (Rejected unless rejected; Approved / Paid when rejected; earlier steps it never went through).
 */
export function flowSteps(
  c: Pick<Claim, "status" | "kind" | "timeline">,
): { status: ClaimStatus; state: StepState; at?: ISODate }[] {
  const order = STATUS_ORDER.filter(
    (s) => !(c.kind === "preauth" && s === "paid"),
  );
  const cur = order.indexOf(c.status);
  const seen = new Set(c.timeline.map((t) => t.status));
  const stateOf = (s: ClaimStatus, i: number): StepState | "skip" => {
    if (s === c.status) return "cur";
    if (s === "rejected") return "skip";
    if ((s === "approved" || s === "paid") && c.status === "rejected")
      return "skip";
    if (i > cur) return "todo";
    return seen.has(s) ? "done" : "skip";
  };
  return order.flatMap((status, i) => {
    const state = stateOf(status, i);
    if (state === "skip") return [];
    // the latest time it reached this step (a claim goes back to verification after missing documents)
    const at = c.timeline.findLast((t) => t.status === status)?.at;
    return [at ? { status, state, at } : { status, state }];
  });
}

// ------------------------------------------------------------------------------------------- documents

const GROUPS: Record<string, string> = {
  Invoice: "Invoices",
  "Medical report": "Medical reports",
  "Lab report": "Lab reports",
  Prescription: "Prescriptions",
  New: "Just added",
};

/** Prototype claimInfo: submitted documents grouped by type, in the order they first appear. */
export function docGroups(docs: ClaimDocument[]): [string, ClaimDocument[]][] {
  const out = new Map<string, ClaimDocument[]>();
  for (const d of docs) {
    const g = GROUPS[d.tag] ?? (d.tag || "Other");
    out.set(g, [...(out.get(g) ?? []), d]);
  }
  return [...out];
}

// ------------------------------------------------------------------------------------------- uploads

// Same limits as ccpl-api's claim upload (uploadClaimFiles): 10MB each, up to 20 files.
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 20;
export const ACCEPT =
  ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";
const TYPES = ["application/pdf", "image/png", "image/jpeg"];
const EXT = /\.(pdf|png|jpe?g)$/i;

/**
 * "PDF, PNG or JPG up to 10MB": splits picked files into the ones to keep and a message per refused one.
 * `already` = files already chosen, so the total never passes MAX_FILES.
 */
export function checkFiles(
  files: File[],
  already = 0,
): {
  accepted: File[];
  problems: string[];
} {
  const accepted: File[] = [];
  const problems: string[] = [];
  for (const f of files) {
    // some browsers leave type empty: fall back to the extension
    if (!(TYPES.includes(f.type) || (!f.type && EXT.test(f.name))))
      problems.push(`${f.name} is not a PDF, PNG or JPG file.`);
    else if (f.size > MAX_FILE_BYTES)
      problems.push(`${f.name} is larger than 10MB.`);
    else if (already + accepted.length >= MAX_FILES)
      problems.push(`${f.name} was not added: up to ${MAX_FILES} files.`);
    else accepted.push(f);
  }
  return { accepted, problems };
}

// ------------------------------------------------------------------------------------------ new claim

export interface ClaimForm {
  policyId: string;
  patientId: string;
  amount: string;
  treatmentDate: string;
  benefitCodes: string[];
  hospitalId: string;
  admitOn: string;
  remarks: string;
  files: File[];
}

export type ClaimFormErrors = Partial<Record<keyof ClaimForm, string>>;

const common = {
  policyId: z.string().min(1, "Please select a policy."),
  patientId: z.string().min(1, "Please select the patient."),
  files: z
    .array(z.custom<File>())
    .min(1, "Please upload supporting documents."),
};
const reimbursement = z.object({
  ...common,
  amount: z
    .string()
    .refine((v) => Number(v) > 0, "Please enter the claimed amount."),
  treatmentDate: z.string().min(1, "Please enter the treatment date."),
  benefitCodes: z
    .array(z.string())
    .min(1, "Please select at least one covered benefit."),
});
const preauth = z.object({
  ...common,
  hospitalId: z.string().min(1, "Please select the planned panel hospital."),
  admitOn: z.string().min(1, "Please choose the expected admission date."),
  amount: z
    .string()
    .refine((v) => Number(v) > 0, "Please enter the estimated cost."),
});

/** First problem per field (null when the form can be sent). */
export function claimFormErrors(
  kind: ClaimKind,
  form: ClaimForm,
): ClaimFormErrors | null {
  return kind === "preauth"
    ? errorsOf(preauth, form)
    : errorsOf(reimbursement, form);
}

/** Today in the member's own time zone, as YYYY-MM-DD. */
export function todayIso(now = new Date()): ISODate {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}
