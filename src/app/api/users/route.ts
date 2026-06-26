import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const dev = await getCurrentDeveloper();
    if (!dev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Resolve active organization
    const cookieStore = await cookies();
    const activeOrgId = cookieStore.get("vestra_active_org")?.value;
    const activeOrg = await prisma.organization.findFirst({
      where: {
        id: activeOrgId || undefined,
        developerId: dev.id,
      },
    });

    if (!activeOrg) {
      return NextResponse.json({ error: "Active organization not set" }, { status: 400 });
    }

    // Fetch all users under the active organization
    const users = await prisma.user.findMany({
      where: { organizationId: activeOrg.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        metadata: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Fetch users error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
