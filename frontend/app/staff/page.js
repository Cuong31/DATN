import StaffDashboard from "../../src/features/staff/pages/StaffDashboard";
import RoleGuard from "../../src/lib/components/RoleGuard";

export default function StaffPage() {
  return (
    <RoleGuard allow={["staff"]}>
      <StaffDashboard />
    </RoleGuard>
  );
}

