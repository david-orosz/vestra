import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const dev = await getCurrentDeveloper();
    if (!dev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, isSandbox } = await request.json();
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: "Organization name is required" }, { status: 400 });
    }

    // Create the organization
    const org = await prisma.organization.create({
      data: {
        name: name.trim(),
        isSandbox: !!isSandbox,
        developerId: dev.id,
      },
    });

    // Automatically set as active organization
    const cookieStore = await cookies();
    cookieStore.set("vestra_active_org", org.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    return NextResponse.json({ success: true, organization: org });
  } catch (error) {
    console.error("Create org error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
