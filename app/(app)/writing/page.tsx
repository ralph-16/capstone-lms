import { Suspense } from "react";
import WritingRoute from "./writing-route";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <WritingRoute />
    </Suspense>
  );
}
