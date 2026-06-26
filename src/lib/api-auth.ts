import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "./db";

export interface ApiAuthResult {
  organizationId?: string;
  errorResponse?: NextResponse;
}

/**
 * Validates the API key from the request Authorization header.
 * If invalid, returns an error response. If valid, updates lastUsedAt and returns the organizationId.
 */
export async function validateApiKey(request: Request): Promise<ApiAuthResult> {
  const authHeader = request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized. Missing or invalid Authorization Bearer header." },
        { status: 401 }
      ),
    };
  }

  const apiKey = authHeader.replace("Bearer ", "").trim();
  const keyHash = crypto.createHash("sha256").update(apiKey).digest("hex");

  try {
    const keyRecord = await prisma.apiKey.findUnique({
      where: { keyHash },
      include: { organization: true },
    });

    if (!keyRecord) {
      return {
        errorResponse: NextResponse.json(
          { error: "Unauthorized. Invalid API Key." },
          { status: 401 }
        ),
      };
    }

    // Update last used timestamp asynchronously to avoid blocking API response
    prisma.apiKey
      .update({
        where: { id: keyRecord.id },
        data: { lastUsedAt: new Date() },
      })
      .catch((err) => console.error("Failed to update lastUsedAt for API Key:", err));

    return { organizationId: keyRecord.organizationId };
  } catch (error) {
    console.error("API Key authentication error:", error);
    return {
      errorResponse: NextResponse.json(
        { error: "Internal Server Error during authentication." },
        { status: 500 }
      ),
    };
  }
}

/**
 * Helper to record logs in the database.
 */
export async function logApiEvent(params: {
  organizationId: string;
  event: string;
  status: "success" | "failed";
  request: Request;
  metadata?: any;
}) {
  const { organizationId, event, status, request, metadata } = params;
  
  const ipAddress = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null;
  const userAgent = request.headers.get("user-agent") || null;

  try {
    await prisma.analyticsLog.create({
      data: {
        organizationId,
        event,
        status,
        ipAddress,
        userAgent,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  } catch (err) {
    console.error("Failed to log API event:", err);
  }
}
