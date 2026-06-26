import { NextResponse } from "next/server";
import { validateApiKey, logApiEvent } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  // Authenticate API Key
  const { organizationId, errorResponse } = await validateApiKey(request);
  if (errorResponse) return errorResponse;
  const orgId = organizationId!;

  // Parse query parameters
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");
  const userId = searchParams.get("userId");

  try {
    if (userId) {
      // Fetch specific user by ID
      const user = await prisma.user.findFirst({
        where: {
          id: userId,
          organizationId: orgId,
        },
      });

      if (!user) {
        await logApiEvent({
          organizationId: orgId,
          event: "users.fetch",
          status: "failed",
          request,
          metadata: { error: "User not found by ID", userId },
        });
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      await logApiEvent({
        organizationId: orgId,
        event: "users.fetch",
        status: "success",
        request,
        metadata: { userId },
      });

      return NextResponse.json({
        id: user.id,
        email: user.email,
        metadata: JSON.parse(user.metadata),
        createdAt: user.createdAt,
      });
    }

    if (email) {
      // Fetch specific user by email
      const user = await prisma.user.findFirst({
        where: {
          email: email.toLowerCase(),
          organizationId: orgId,
        },
      });

      if (!user) {
        await logApiEvent({
          organizationId: orgId,
          event: "users.fetch",
          status: "failed",
          request,
          metadata: { error: "User not found by email", email },
        });
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      await logApiEvent({
        organizationId: orgId,
        event: "users.fetch",
        status: "success",
        request,
        metadata: { userId: user.id, email },
      });

      return NextResponse.json({
        id: user.id,
        email: user.email,
        metadata: JSON.parse(user.metadata),
        createdAt: user.createdAt,
      });
    }

    // Default: fetch list of users (limited to 100 for safety)
    const users = await prisma.user.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    await logApiEvent({
      organizationId: orgId,
      event: "users.fetch",
      status: "success",
      request,
      metadata: { count: users.length },
    });

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        metadata: JSON.parse(u.metadata),
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    console.error("Client API Fetch users error:", error);
    await logApiEvent({
      organizationId: orgId,
      event: "users.fetch",
      status: "failed",
      request,
      metadata: { error: "Internal Server Error" },
    });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
