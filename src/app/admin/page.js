import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import AccessDenied from "@/components/AccessDenied";
import AdminWorkstation from "@/components/AdminWorkstation";

export default async function AdminPage() {
  const user = await getSessionUser(["admin"]);

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (user.role !== "admin") {
    return <AccessDenied user={user} requiredRole="Admin" />;
  }

  return <AdminWorkstation initialUser={user} />;
}
