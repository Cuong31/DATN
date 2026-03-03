import AdminDashboard from "../../src/features/admin/pages/AdminDashboard";
import RoleGuard from "../../src/lib/components/RoleGuard";

export default function AdminPage() {
  return (
    <RoleGuard allow={["admin"]}>
      <AdminDashboard />
    </RoleGuard>
  );
}

