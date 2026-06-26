import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkAndClearSandbox } from "@/lib/sandbox";
import Sidebar from "@/components/Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dev = await getCurrentDeveloper();

  if (!dev) {
    redirect("/login");
  }

  // Fetch all organizations for the current developer
  const organizations = await prisma.organization.findMany({
    where: { developerId: dev.id },
    orderBy: { createdAt: "asc" },
  });

  // Handle case where developer somehow has no organizations
  let activeOrgs = [...organizations];
  if (activeOrgs.length === 0) {
    const defaultOrg = await prisma.organization.create({
      data: {
        name: "My First Sandbox",
        isSandbox: true,
        developerId: dev.id,
      },
    });
    activeOrgs.push(defaultOrg);
  }

  // Get active org from cookie, fallback to first org
  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get("vestra_active_org")?.value;
  let activeOrg = activeOrgs.find((o) => o.id === activeOrgId);
  
  if (!activeOrg) {
    activeOrg = activeOrgs[0];
  }

  // Trigger dynamic sandbox auto-clear check
  await checkAndClearSandbox(activeOrg.id);

  return (
    <div className="dashboard-container">
      <Sidebar
        developerEmail={dev.email}
        organizations={activeOrgs.map((o) => ({
          id: o.id,
          name: o.name,
          isSandbox: o.isSandbox,
        }))}
        activeOrgId={activeOrg.id}
      />
      
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
