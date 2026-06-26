import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { comparePassword, setDeveloperSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    // Find developer
    const dev = await prisma.developer.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!dev) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Verify password
    const isPasswordCorrect = await comparePassword(password, dev.passwordHash);
    if (!isPasswordCorrect) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Set cookie session
    await setDeveloperSession(dev.id, dev.email);

    return NextResponse.json({
      success: true,
      developer: { id: dev.id, email: dev.email },
    });
  } catch (error: any) {
    console.error("Developer login error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during login." },
      { status: 500 }
    );
  }
}
