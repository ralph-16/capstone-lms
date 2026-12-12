import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ padding: 24 }}>
      <div className="card" style={{ maxWidth: 520, margin: "48px auto" }}>
        <h2>Page not found</h2>
        <p className="card-sub">That address does not exist in this demo.</p>
        <Link className="btn primary" href="/overview" style={{ marginTop: 12 }}>Back to overview</Link>
      </div>
    </div>
  );
}
