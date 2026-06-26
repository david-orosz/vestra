import { NextResponse } from "next/server";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const dev = await getCurrentDeveloper();
    if (!dev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId } = await params;
    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    // Find the user and check developer ownership of the organization
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        organization: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.organization.developerId !== dev.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Delete the user and log in analytics
    await prisma.$transaction([
      prisma.user.delete({
        where: { id: userId },
      }),
      prisma.analyticsLog.create({
        data: {
          organizationId: user.organizationId,
          event: "user.delete",
          status: "success",
          metadata: JSON.stringify({
            userId: user.id,
            email: user.email,
            deletedAt: new Date().toISOString(),
          }),
        },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete user error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
