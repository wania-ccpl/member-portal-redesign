import { useCurrentPolicy } from "@/api/queries";

/** Prototype policyPicker(): the hero's "Policy:" select, bound to the chosen policy in the session. */
export function PolicyPicker() {
  const { policy, policies, setPolicyId } = useCurrentPolicy();
  return (
    <label
      className="row small muted"
      style={{ gap: 8, minWidth: 0, maxWidth: "100%" }}
    >
      <span style={{ fontWeight: 600 }}>Policy:</span>
      <select
        className="input"
        style={{
          width: "auto",
          minWidth: 0,
          maxWidth: "100%",
          flex: "1 1 auto",
          height: 40,
        }}
        value={policy?.id ?? ""}
        onChange={(e) => setPolicyId(e.target.value)}
        disabled={!policy}
      >
        {policies.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.company ?? "Personal"}
          </option>
        ))}
      </select>
    </label>
  );
}
