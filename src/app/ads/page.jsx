"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import SimpleManager from "@/components/SimpleManager";

export default function AdsPage() {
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
        eyebrow="Ads"
        title="Ad Slots"
        description="Control sponsor banners and homepage ad placements."
        formTitle="Add ad slot"
        listTitle="Current ads"
        nameLabel="Ad title"
        tagLabel="Placement"
        namePlaceholder="Homepage Hero Banner"
        tagPlaceholder="hero-top"
        extraFields={[
          { key: "imageUrl", label: "Image URL", placeholder: "https://..." },
          { key: "targetUrl", label: "Target URL", placeholder: "https://..." }
        ]}
        apiType="ads"
        token={token}
      />
    </AdminShell>
  );
}
