import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import AccessDenied from "@/components/AccessDenied";
import NurseWorkstation from "@/components/NurseWorkstation";

export default async function NurseCounterPage() {
  const user = await getSessionUser(["nurse", "admin"]);

  if (!user) {
    redirect("/login?next=/nurse");
  }

  if (user.role !== "nurse" && user.role !== "admin") {
    return <AccessDenied user={user} requiredRole="Nurse or Admin" />;
  }

  return <NurseWorkstation initialUser={user} />;
}
