import type { Metadata } from "next";
import { LoginPage } from "@/components/login";

export const metadata: Metadata = {
  title: "Sign in — Provenance",
};

export default function Home() {
  return <LoginPage />;
}
