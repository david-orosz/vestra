import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, setDeveloperSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Valid email and password (minimum 6 characters) are required." },
        { status: 400 }
      );
    }

    // Check if developer already exists
    const existingDev = await prisma.developer.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingDev) {
      return NextResponse.json(
        { error: "Developer with this email already exists." },
        { status: 409 }
      );
    }

    // Hash password and create developer
    const passwordHash = await hashPassword(password);
    
    // Use transaction to create developer and default sandbox organization
    const dev = await prisma.$transaction(async (tx) => {
      const newDev = await tx.developer.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
        },
      });

      // Provision first organization in Sandbox mode
      await tx.organization.create({
        data: {
          name: "My First Sandbox",
          isSandbox: true,
          developerId: newDev.id,
        },
      });

      return newDev;
    });

    // Set auth cookie session
    await setDeveloperSession(dev.id, dev.email);

    return NextResponse.json({
      success: true,
      developer: { id: dev.id, email: dev.email },
    });
  } catch (error: any) {
    console.error("Developer signup error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during signup." },
      { status: 500 }
    );
  }
}
