import { useCurrentPolicy } from "@/api/queries";

/**
 * The member's policies as pill buttons: one tap switches, and every name is readable (the old dropdown cut long
 * names off on phones). Two policies share the width; more scroll sideways. With a single policy it shows that
 * policy, so the member always sees which one the page is about. `onChange` lets a page reset its own state.
 */
export function PolicyPicker({ onChange }: { onChange?: (id: string) => void }) {
  const { policy, policies, setPolicyId } = useCurrentPolicy();
  if (!policies.length) return null;
  return (
    <div className={`pol-pills${policies.length > 2 ? " pol-many" : ""}`} role="group" aria-label="Policy">
      {policies.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={p.id === policy?.id}
          onClick={() => {
            if (p.id === policy?.id) return;
            setPolicyId(p.id);
            onChange?.(p.id);
          }}
        >
          <b>{p.name}</b>
          <small>{p.company ?? "Personal plan"}</small>
        </button>
      ))}
    </div>
  );
}
