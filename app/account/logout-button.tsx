"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  async function logout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }
  return <button onClick={logout} className="logout-button">退出登录</button>;
}
