"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import SimpleManager from "@/components/SimpleManager";

export default function HighlightsPage() {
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
        eyebrow="Highlights"
        title="Highlights Library"
        description="Curate highlight clips and featured replays for the homepage sections."
        formTitle="Add highlight"
        listTitle="Current highlights"
        nameLabel="Highlight title"
        tagLabel="Match tag"
        namePlaceholder="India vs Australia - Top 10 shots"
        tagPlaceholder="IND vs AUS"
        extraFields={[
          { key: "thumbnailUrl", label: "Thumbnail URL", placeholder: "https://..." },
          { key: "videoUrl", label: "Video URL", placeholder: "https://..." }
        ]}
        apiType="highlights"
        token={token}
      />
    </AdminShell>
  );
}
