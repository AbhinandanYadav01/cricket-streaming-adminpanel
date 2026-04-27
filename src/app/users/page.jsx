"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import SimpleManager from "@/components/SimpleManager";

export default function UsersPage() {
  const router = useRouter();
  const { isAuthenticated, token } = useAdminAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <AdminShell>
      <SimpleManager
        eyebrow="Users"
        title="User Accounts"
        description="Review access, bans, and account roles for the platform."
        formTitle="Add user"
        listTitle="Current users"
        nameLabel="User name"
        tagLabel="Role"
        namePlaceholder="Admin User"
        tagPlaceholder="admin"
        extraFields={[
          { key: "email", label: "Email", placeholder: "admin@cricwave.com", type: "email" }
        ]}
        apiType="users"
        token={token}
      />
    </AdminShell>
  );
}
