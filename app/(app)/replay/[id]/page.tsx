"use client";

import { use } from "react";
import { ReplayPlayerView } from "@/views/replay";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ReplayPlayerView id={id} />;
}
