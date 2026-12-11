import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (user?.role !== "admin" && !(adminEmail && user?.email.toLowerCase() === adminEmail)) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { adminId: session.user.id };
}

async function protectedTarget(userId: string) {
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true } });
  if (!target) return { error: NextResponse.json({ error: "用户不存在" }, { status: 404 }) };
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (target.role === "admin" || (adminEmail && target.email.toLowerCase() === adminEmail)) {
    return { error: NextResponse.json({ error: "为保护管理员账户，此账户不能通过用户管理修改或删除" }, { status: 403 }) };
  }
  return { target };
}

export async function GET(request: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;
  const url = new URL(request.url);
  const search = (url.searchParams.get("search") || "").trim().slice(0, 100);
  const page = Math.max(1, Number(url.searchParams.get("page") || 1) || 1);
  const pageSize = 20;
  const where = search ? {
    OR: [
      { email: { contains: search, mode: "insensitive" as const } },
      { name: { contains: search, mode: "insensitive" as const } },
      ...( /^\d+$/.test(search) ? [{ uid: Number(search) }] : []),
    ],
  } : {};
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where, orderBy: { uid: "asc" }, skip: (page - 1) * pageSize, take: pageSize,
      select: { id: true, uid: true, name: true, email: true, role: true, banned: true, createdAt: true, pointsAccount: { select: { balance: true } } },
    }),
    prisma.user.count({ where }),
  ]);
  return NextResponse.json({ users: users.map(user => ({ ...user, points: user.pointsAccount?.balance ?? 0, pointsAccount: undefined })), total, page, pageSize });
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "请输入有效邮箱地址" }, { status: 400 });
  if (!name || name.length > 40) return NextResponse.json({ error: "昵称需为 1–40 个字符" }, { status: 400 });
  if (password.length < 8 || password.length > 128) return NextResponse.json({ error: "初始密码需为 8–128 位" }, { status: 400 });
  try {
    const created = await auth.api.createUser({ body: { email, name, password, role: "user" }, headers: await headers() });
    return NextResponse.json({ success: true, user: { id: created.user.id, email: created.user.email, name: created.user.name } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/already|exists|unique/i.test(message)) return NextResponse.json({ error: "该邮箱已注册" }, { status: 409 });
    console.error("Admin create user failed:", error);
    return NextResponse.json({ error: "创建用户失败，请检查信息后重试" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;
  const body = await request.json().catch(() => null);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  const action = typeof body?.action === "string" ? body.action : "profile";
  if (!userId) return NextResponse.json({ error: "缺少用户编号" }, { status: 400 });
  const guard = await protectedTarget(userId);
  if ("error" in guard) return guard.error;

  try {
    if (action === "password") {
      const password = typeof body.password === "string" ? body.password : "";
      if (password.length < 8 || password.length > 128) return NextResponse.json({ error: "密码需为 8–128 位" }, { status: 400 });
      await auth.api.setUserPassword({ body: { userId, newPassword: password }, headers: await headers() });
      await auth.api.revokeUserSessions({ body: { userId }, headers: await headers() });
      return NextResponse.json({ success: true });
    }

    if (action === "status") {
      if (typeof body.banned !== "boolean") return NextResponse.json({ error: "无效的账户状态" }, { status: 400 });
      if (body.banned) {
        await auth.api.banUser({ body: { userId, banReason: "由网站管理员禁用" }, headers: await headers() });
      } else {
        await auth.api.unbanUser({ body: { userId }, headers: await headers() });
      }
      return NextResponse.json({ success: true, banned: body.banned });
    }

    if (action !== "profile") return NextResponse.json({ error: "不支持的操作" }, { status: 400 });
    const uid = Number(body.uid);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!Number.isSafeInteger(uid) || uid < 1 || uid > 2147483647) return NextResponse.json({ error: "UID 必须是正整数" }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "请输入有效邮箱地址" }, { status: 400 });
    if (!name || name.length > 40) return NextResponse.json({ error: "昵称需为 1–40 个字符" }, { status: 400 });
    const collision = await prisma.user.findFirst({ where: { OR: [{ uid }, { email }], NOT: { id: userId } }, select: { uid: true, email: true } });
    if (collision) return NextResponse.json({ error: collision.uid === uid ? "该 UID 已被占用" : "该邮箱已被使用" }, { status: 409 });

    await prisma.$transaction(async tx => {
      await tx.user.update({ where: { id: userId }, data: { uid, email, emailVerified: false, name } });
      await tx.$queryRaw`SELECT setval('user_uid_seq', GREATEST(COALESCE((SELECT MAX(uid) FROM "user"), 1), 1), true)`;
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin update user failed:", error);
    return NextResponse.json({ error: "修改失败，请检查邮箱或 UID 是否重复" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;
  const body = await request.json().catch(() => null);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) return NextResponse.json({ error: "缺少用户编号" }, { status: 400 });
  const guard = await protectedTarget(userId);
  if ("error" in guard) return guard.error;
  try {
    await auth.api.removeUser({ body: { userId }, headers: await headers() });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete user failed:", error);
    return NextResponse.json({ error: "删除用户失败" }, { status: 400 });
  }
}
