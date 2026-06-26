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

    return NextResponse.json({ organization: activeOrg });
  } catch (error) {
    console.error("Fetch active org settings error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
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

    const { name, isSandbox, dashboardEnabled } = await request.json();
    
    const updateData: any = {};
    if (name !== undefined) {
      if (name.trim().length === 0) {
        return NextResponse.json({ error: "Organization name cannot be empty" }, { status: 400 });
      }
      updateData.name = name.trim();
    }
    if (isSandbox !== undefined) {
      updateData.isSandbox = !!isSandbox;
      // If converting to sandbox, reset last cleared timestamp to now to start 24h timer fresh
      if (updateData.isSandbox && !activeOrg.isSandbox) {
        updateData.lastClearedAt = new Date();
      }
    }
    if (dashboardEnabled !== undefined) {
      updateData.dashboardEnabled = !!dashboardEnabled;
    }

    const updatedOrg = await prisma.organization.update({
      where: { id: activeOrg.id },
      data: updateData,
    });

    return NextResponse.json({ success: true, organization: updatedOrg });
  } catch (error) {
    console.error("Update active org settings error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
