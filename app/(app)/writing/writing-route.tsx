"use client";

import { useSearchParams } from "next/navigation";
import { WritingView } from "@/views/writing";

export default function WritingRoute() {
  const params = useSearchParams();
  return <WritingView assignmentId={params.get("assignment") || undefined} />;
}
