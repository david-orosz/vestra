import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "vestra_jwt_secret_key_12345_dev_only";
const COOKIE_NAME = "vestra_session";

// Password Hashing
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Session Tokens (JWT)
export interface SessionPayload {
  developerId: string;
  email: string;
}

export function signSessionToken(payload: SessionPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionPayload;
  } catch (error) {
    return null;
  }
}

// Cookie Helpers for Developers
export async function setDeveloperSession(developerId: string, email: string) {
  const token = signSessionToken({ developerId, email });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearDeveloperSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getDeveloperSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get(COOKIE_NAME);
  if (!tokenCookie) return null;
  return verifySessionToken(tokenCookie.value);
}

export async function getCurrentDeveloper() {
  const session = await getDeveloperSession();
  if (!session) return null;
  
  try {
    const dev = await prisma.developer.findUnique({
      where: { id: session.developerId },
    });
    return dev;
  } catch (error) {
    return null;
  }
}
