import type { Metadata } from "next";
import { getPageMetadata } from "@/lib/page-metadata";
import PageClient from "./PageClient";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("账户");
}

export default function Page() {
  return <PageClient />;
}
