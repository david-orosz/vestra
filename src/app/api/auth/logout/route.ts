import { NextResponse } from "next/server";
import { clearDeveloperSession } from "@/lib/auth";

export async function POST() {
  try {
    await clearDeveloperSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Developer logout error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during logout." },
      { status: 500 }
    );
  }
}
