import { NextResponse } from "next/server";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ keyId: string }> }
) {
  try {
    const dev = await getCurrentDeveloper();
    if (!dev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { keyId } = await params;
    if (!keyId) {
      return NextResponse.json({ error: "Key ID is required" }, { status: 400 });
    }

    // Find the API key and check if developer owns the associated organization
    const key = await prisma.apiKey.findUnique({
      where: { id: keyId },
      include: {
        organization: true,
      },
    });

    if (!key) {
      return NextResponse.json({ error: "API Key not found" }, { status: 404 });
    }

    if (key.organization.developerId !== dev.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Delete the key
    await prisma.apiKey.delete({
      where: { id: keyId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Revoke API key error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
