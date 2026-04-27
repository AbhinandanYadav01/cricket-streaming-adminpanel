"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import SimpleManager from "@/components/SimpleManager";

export default function LeaguesPage() {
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
        eyebrow="Leagues"
        title="League Directory"
        description="Organize IPL, PSL, BBL, ODI series, and tournament categories from here."
        formTitle="Create new league"
        listTitle="Current leagues"
        nameLabel="League name"
        tagLabel="League code"
        namePlaceholder="Indian Premier League"
        tagPlaceholder="IPL"
        extraFields={[
          { key: "logoUrl", label: "League logo URL", placeholder: "https://..." },
          { key: "season", label: "Season", placeholder: "2026" }
        ]}
        apiType="leagues"
        token={token}
      />
    </AdminShell>
  );
}
