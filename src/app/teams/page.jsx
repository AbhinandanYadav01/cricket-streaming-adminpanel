"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import SimpleManager from "@/components/SimpleManager";

export default function TeamsPage() {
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
        eyebrow="Teams"
        title="Team Logos & Details"
        description="Manage team logos, short codes, and branding for the frontend cards."
        formTitle="Create new team"
        listTitle="Current teams"
        nameLabel="Team name"
        tagLabel="Short code"
        namePlaceholder="Mumbai Indians"
        tagPlaceholder="MI"
        extraFields={[
          { key: "logoUrl", label: "Team logo URL", placeholder: "https://..." },
          { key: "country", label: "Country", placeholder: "India" }
        ]}
        apiType="teams"
        token={token}
      />
    </AdminShell>
  );
}
