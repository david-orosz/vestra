import { prisma } from "./db";

/**
 * Checks if a sandbox organization needs to be cleared (older than 24h)
 * or performs a forced manual clear.
 * 
 * @param organizationId The organization ID to check
 * @param force If true, clears the data immediately regardless of time elapsed
 * @returns boolean indicating if a clear was performed
 */
export async function checkAndClearSandbox(organizationId: string, force: boolean = false): Promise<boolean> {
  try {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!org || !org.isSandbox) {
      return false;
    }

    const lastCleared = new Date(org.lastClearedAt).getTime();
    const now = new Date().getTime();
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (force || now - lastCleared > twentyFourHours) {
      // Clear all end-users in this sandbox organization
      await prisma.user.deleteMany({
        where: { organizationId },
      });

      // Clear all analytics logs for this sandbox organization
      await prisma.analyticsLog.deleteMany({
        where: { organizationId },
      });

      // Update the organization's last cleared timestamp
      await prisma.organization.update({
        where: { id: organizationId },
        data: { lastClearedAt: new Date() },
      });

      // Log the clear event as a new event
      await prisma.analyticsLog.create({
        data: {
          organizationId,
          event: "system.sandbox_clear",
          status: "success",
          metadata: JSON.stringify({
            forced: force,
            timestamp: new Date().toISOString(),
          }),
        },
      });

      return true;
    }

    return false;
  } catch (error) {
    console.error("Error checking or clearing sandbox:", error);
    return false;
  }
}
