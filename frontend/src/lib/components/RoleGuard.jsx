"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../hooks/useAuth";

const normalizeRole = (role) => {
  if (!role) return "customer";
  const val = String(role).toLowerCase();
  if (val === "user") return "customer";
  return val;
};

const RoleGuard = ({ allow = [], children }) => {
  const router = useRouter();
  const { authenticated, loading, user } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!authenticated) {
      router.replace("/login");
      return;
    }
    const role = normalizeRole(user?.role);
    if (allow.length > 0 && !allow.includes(role)) {
      router.replace("/403");
    }
  }, [authenticated, loading, user, allow, router]);

  if (loading) return null;
  if (!authenticated) return null;
  const role = normalizeRole(user?.role);
  if (allow.length > 0 && !allow.includes(role)) return null;
  return children;
};

export default RoleGuard;

