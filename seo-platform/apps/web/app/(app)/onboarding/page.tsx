"use client";

// The one-time setup. Once the workspace is set up this page is gone: it opens the dashboard, and changes are made
// under Settings → Edit setup.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChatSetup } from "@/components/onboarding/chat-setup";
import { SetupWizard } from "@/components/onboarding/setup-wizard";
import { Spinner } from "@/components/ui";
import { useMe } from "@/lib/hooks";

function OnboardingInner() {
  const classic = useSearchParams().get("form") === "1";
  const me = useMe();
  const router = useRouter();
  // Decided once, when the page opens: finishing the wizard here still shows its result before moving on.
  const [doneBefore] = useState(() => Boolean(me.data?.tenant.onboarding_completed_at));
  useEffect(() => {
    if (doneBefore) router.replace("/dashboard");
  }, [doneBefore, router]);
  if (doneBefore) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }
  return classic ? <SetupWizard mode="first" /> : <ChatSetup />;
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <OnboardingInner />
    </Suspense>
  );
}
