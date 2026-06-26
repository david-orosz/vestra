import { NextResponse } from "next/server";
import { validateApiKey, logApiEvent } from "@/lib/api-auth";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  // Authenticate API Key
  const { organizationId, errorResponse } = await validateApiKey(request);
  if (errorResponse) return errorResponse;
  const orgId = organizationId!;

  let email = "";
  let password = "";
  let metadata: any = {};

  try {
    const body = await request.json();
    email = body.email;
    password = body.password;
    metadata = body.metadata || {};
  } catch (err) {
    await logApiEvent({
      organizationId: orgId,
      event: "auth.signup",
      status: "failed",
      request,
      metadata: { error: "Malformed JSON body" },
    });
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!email || !password || password.length < 6) {
    await logApiEvent({
      organizationId: orgId,
      event: "auth.signup",
      status: "failed",
      request,
      metadata: { error: "Missing fields or short password", email },
    });
    return NextResponse.json(
      { error: "Email and password (minimum 6 characters) are required." },
      { status: 400 }
    );
  }

  try {
    // Check if user already exists in this organization
    const existingUser = await prisma.user.findFirst({
      where: {
        organizationId: orgId,
        email: email.toLowerCase(),
      },
    });

    if (existingUser) {
      await logApiEvent({
        organizationId: orgId,
        event: "auth.signup",
        status: "failed",
        request,
        metadata: { error: "User already exists", email },
      });
      return NextResponse.json(
        { error: "User with this email already exists in this organization." },
        { status: 409 }
      );
    }

    // Hash password and store user
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        metadata: JSON.stringify(metadata),
        organizationId: orgId,
      },
    });

    // Log success
    await logApiEvent({
      organizationId: orgId,
      event: "auth.signup",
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
    console.error("Client API Signup error:", error);
    await logApiEvent({
      organizationId: orgId,
      event: "auth.signup",
      status: "failed",
      request,
      metadata: { error: "Internal Server Error" },
    });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
