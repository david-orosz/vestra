import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkAndClearSandbox } from "@/lib/sandbox";

export async function POST() {
  try {
    const dev = await getCurrentDeveloper();
    if (!dev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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

    if (!activeOrg.isSandbox) {
      return NextResponse.json({ error: "Only Sandbox organizations can be manually reset." }, { status: 400 });
    }

    // Force clear the sandbox data
    const cleared = await checkAndClearSandbox(activeOrg.id, true);

    return NextResponse.json({ success: cleared });
  } catch (error) {
    console.error("Reset active sandbox error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
