import { NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/admin-auth";

export async function GET() {
  const access = await getAdminAccess();
  if (!access.authenticated) return NextResponse.json({ isAdmin: false }, { status: 401 });
  return NextResponse.json({ isAdmin: access.isAdmin });
}
