import { describe, expect, it } from "vitest";
import {
  checkFiles,
  claimFormErrors,
  docGroups,
  flowSteps,
  type ClaimForm,
} from "./claim-logic";

const file = (name: string, type: string, size = 1000) => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("flowSteps", () => {
  it("leaves out Rejected and steps the claim never went through", () => {
    const steps = flowSteps({
      kind: "reimbursement",
      status: "action_needed",
      timeline: [
        { status: "submitted", at: "2026-11-06" },
        { status: "under_review", at: "2026-11-07" },
        { status: "action_needed", at: "2026-11-10" },
      ],
    });
    expect(steps.map((s) => [s.status, s.state])).toEqual([
      ["submitted", "done"],
      ["action_needed", "cur"],
      ["under_review", "todo"],
      ["decision", "todo"],
      ["approved", "todo"],
      ["paid", "todo"],
    ]);
    expect(steps[0]!.at).toBe("2026-11-06");
  });

  it("dates a step by the last time the claim reached it", () => {
    const steps = flowSteps({
      kind: "reimbursement",
      status: "under_review",
      timeline: [
        { status: "submitted", at: "2026-11-06" },
        { status: "under_review", at: "2026-11-07" },
        { status: "action_needed", at: "2026-11-10" },
        { status: "under_review", at: "2026-11-30" },
      ],
    });
    expect(steps.find((s) => s.status === "under_review")!.at).toBe(
      "2026-11-30",
    );
  });

  it("a rejected claim ends at Rejected; a pre-approval has no Paid step", () => {
    const rejected = flowSteps({
      kind: "reimbursement",
      status: "rejected",
      timeline: [
        { status: "submitted", at: "2026-08-03" },
        { status: "under_review", at: "2026-08-04" },
        { status: "rejected", at: "2026-08-06" },
      ],
    });
    expect(rejected.map((s) => s.status)).toEqual([
      "submitted",
      "under_review",
      "rejected",
    ]);
    const pre = flowSteps({
      kind: "preauth",
      status: "approved",
      timeline: [
        { status: "submitted", at: "2026-11-15" },
        { status: "approved", at: "2026-11-16" },
      ],
    });
    expect(pre.map((s) => s.status)).toEqual(["submitted", "approved"]);
  });
});

describe("docGroups", () => {
  it("groups by type in first-seen order", () => {
    const g = docGroups([
      { id: "1", name: "a.pdf", tag: "Invoice" },
      { id: "2", name: "b.pdf", tag: "Lab report" },
      { id: "3", name: "c.pdf", tag: "Invoice" },
      { id: "4", name: "d.pdf", tag: "New" },
    ]);
    expect(g.map(([k, l]) => [k, l.map((d) => d.id)])).toEqual([
      ["Invoices", ["1", "3"]],
      ["Lab reports", ["2"]],
      ["Just added", ["4"]],
    ]);
  });
});

describe("checkFiles", () => {
  it("keeps PDF / PNG / JPG up to 10MB and explains the rest", () => {
    const { accepted, problems } = checkFiles([
      file("bill.pdf", "application/pdf"),
      file("photo.JPG", ""),
      file(
        "notes.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
      file("scan.png", "image/png", 10 * 1024 * 1024 + 1),
    ]);
    expect(accepted.map((f) => f.name)).toEqual(["bill.pdf", "photo.JPG"]);
    expect(problems).toEqual([
      "notes.docx is not a PDF, PNG or JPG file.",
      "scan.png is larger than 10MB.",
    ]);
  });

  it("stops at 20 files in total", () => {
    const { accepted, problems } = checkFiles(
      [file("a.pdf", "application/pdf"), file("b.pdf", "application/pdf")],
      19,
    );
    expect(accepted.map((f) => f.name)).toEqual(["a.pdf"]);
    expect(problems).toEqual(["b.pdf was not added: up to 20 files."]);
  });
});

describe("claimFormErrors", () => {
  const empty: ClaimForm = {
    policyId: "",
    patientId: "",
    amount: "",
    treatmentDate: "",
    benefitCodes: [],
    hospitalId: "",
    admitOn: "",
    remarks: "",
    files: [],
  };

  it("asks for what each claim type needs", () => {
    expect(claimFormErrors("reimbursement", { ...empty, amount: "0" })).toEqual(
      {
        policyId: "Please select a policy.",
        patientId: "Please select the patient.",
        files: "Please upload supporting documents.",
        amount: "Please enter the claimed amount.",
        treatmentDate: "Please enter the treatment date.",
        benefitCodes: "Please select at least one covered benefit.",
      },
    );
    expect(Object.keys(claimFormErrors("preauth", empty)!)).toEqual([
      "policyId",
      "patientId",
      "files",
      "hospitalId",
      "admitOn",
      "amount",
    ]);
  });

  it("passes a complete form", () => {
    const files = [file("bill.pdf", "application/pdf")];
    const base = { ...empty, policyId: "p", patientId: "x", files };
    expect(
      claimFormErrors("reimbursement", {
        ...base,
        amount: "4200",
        treatmentDate: "2026-11-04",
        benefitCodes: ["OPD"],
      }),
    ).toBeNull();
    expect(
      claimFormErrors("preauth", {
        ...base,
        hospitalId: "h",
        admitOn: "2026-12-01",
        amount: "85000",
      }),
    ).toBeNull();
  });
});
