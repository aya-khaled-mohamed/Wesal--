import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const schema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  role: z.enum(["CITIZEN", "JOURNALIST", "MODERATOR", "ADMIN"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN", "MODERATOR"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user update" }, { status: 400 });
  }

  // Only ADMIN may change user roles
  if (parsed.data.role && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only administrators can modify user roles", errorAr: "تغيير الصلاحيات متاح لمدير النظام فقط." },
      { status: 403 }
    );
  }

  if (id === auth.user.id && parsed.data.status === "SUSPENDED") {
    return NextResponse.json({ error: "Cannot suspend your own account" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
    },
    select: { id: true, fullName: true, email: true, role: true, status: true },
  });

  if (parsed.data.status === "SUSPENDED") {
    await prisma.session.deleteMany({ where: { userId: id } });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    action: "ADMIN_USER_UPDATED",
    entityType: "USER",
    entityId: id,
    req,
    details: parsed.data,
  });

  return NextResponse.json({ user: updated });
}
