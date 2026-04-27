"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import SimpleManager from "@/components/SimpleManager";

export default function PagesPage() {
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
        eyebrow="Pages"
        title="Static Pages"
        description="Manage About, Contact, and footer pages for the frontend."
        formTitle="Create new page"
        listTitle="Current pages"
        nameLabel="Page title"
        tagLabel="Slug"
        namePlaceholder="Privacy Policy"
        tagPlaceholder="privacy"
        extraFields={[
          { key: "content", label: "Page content", placeholder: "Write summary..." }
        ]}
        apiType="pages"
        token={token}
      />
    </AdminShell>
  );
}
