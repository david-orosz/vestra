import { NextResponse } from "next/server";
import { validateApiKey, logApiEvent } from "@/lib/api-auth";
import { comparePassword } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  // Authenticate API Key
  const { organizationId, errorResponse } = await validateApiKey(request);
  if (errorResponse) return errorResponse;
  const orgId = organizationId!;

  let email = "";
  let password = "";

  try {
    const body = await request.json();
    email = body.email;
    password = body.password;
  } catch (err) {
    await logApiEvent({
      organizationId: orgId,
      event: "auth.login",
      status: "failed",
      request,
      metadata: { error: "Malformed JSON body" },
    });
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!email || !password) {
    await logApiEvent({
      organizationId: orgId,
      event: "auth.login",
      status: "failed",
      request,
      metadata: { error: "Missing email or password", email },
    });
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  try {
    // Find user under this organization
    const user = await prisma.user.findFirst({
      where: {
        organizationId: orgId,
        email: email.toLowerCase(),
      },
    });

    if (!user) {
      await logApiEvent({
        organizationId: orgId,
        event: "auth.login",
        status: "failed",
        request,
        metadata: { error: "User not found", email },
      });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // Verify password
    const isCorrect = await comparePassword(password, user.passwordHash);
    if (!isCorrect) {
      await logApiEvent({
        organizationId: orgId,
        event: "auth.login",
        status: "failed",
        request,
        metadata: { error: "Invalid password", email },
      });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // Log success
    await logApiEvent({
      organizationId: orgId,
      event: "auth.login",
      status: "success",
      request,
      metadata: { userId: user.id, email: user.email },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        metadata: JSON.parse(user.metadata),
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Client API Login error:", error);
    await logApiEvent({
      organizationId: orgId,
      event: "auth.login",
      status: "failed",
      request,
      metadata: { error: "Internal Server Error" },
    });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
