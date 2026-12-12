"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="login" style={{ display: "block", padding: 24 }}>
      <div className="card" style={{ maxWidth: 520, margin: "48px auto" }}>
        <h2>Something went wrong</h2>
        <p className="card-sub">This demo hit an unexpected error. Your saved demo data is still in this browser.</p>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={reset}>Try again</button>
          <Link className="btn" href="/overview">Back to overview</Link>
        </div>
      </div>
    </div>
  );
}
