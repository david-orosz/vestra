import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";

// Helper to generate a secure random API key
function generateApiKey(isSandbox: boolean): string {
  const prefix = isSandbox ? "vst_sandbox_" : "vst_live_";
  const bytes = crypto.randomBytes(24).toString("hex");
  return `${prefix}${bytes}`;
}

// Helper to hash an API key
export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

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

    // List all API keys for organization
    const keys = await prisma.apiKey.findMany({
      where: { organizationId: activeOrg.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        maskedKey: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });

    return NextResponse.json({ keys });
  } catch (error) {
    console.error("Fetch API keys error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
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

    const { name } = await request.json();
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: "Key name is required" }, { status: 400 });
    }

    // Generate raw API key
    const rawKey = generateApiKey(activeOrg.isSandbox);
    const keyHash = hashApiKey(rawKey);
    
    // Mask key (e.g. vst_sandbox_abcd...efgh)
    const prefixLength = activeOrg.isSandbox ? 12 : 9; // vst_sandbox_ vs vst_live_
    const maskedKey = `${rawKey.substring(0, prefixLength)}...${rawKey.substring(rawKey.length - 4)}`;

    // Save to DB
    const keyRecord = await prisma.apiKey.create({
      data: {
        name: name.trim(),
        keyHash,
        maskedKey,
        organizationId: activeOrg.id,
      },
    });

    return NextResponse.json({
      success: true,
      rawKey,
      key: {
        id: keyRecord.id,
        name: keyRecord.name,
        maskedKey: keyRecord.maskedKey,
        createdAt: keyRecord.createdAt,
      },
    });
  } catch (error) {
    console.error("Create API key error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
