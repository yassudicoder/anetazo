"use client";

// Settings → Edit setup: every answer of the one-time setup on one page, saved at once. Not a second onboarding.
import { SetupWizard } from "@/components/onboarding/setup-wizard";

export default function EditSetupPage() {
  return <SetupWizard mode="edit" />;
}
