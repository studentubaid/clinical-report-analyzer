import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import AccessDenied from "@/components/AccessDenied";
import DoctorWorkstation from "@/components/DoctorWorkstation";

export default async function DoctorWorkstationPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login?next=/doctor");
  }

  if (user.role !== "doctor" && user.role !== "admin") {
    return <AccessDenied user={user} requiredRole="Doctor or Admin" />;
  }

  return <DoctorWorkstation user={user} />;
}
