import { AgentHomeDashboard } from "@/components/agenthome-dashboard";
import { getDashboardData } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function Home() {
  const dashboard = await getDashboardData();
  return <AgentHomeDashboard initialData={dashboard} />;
}
