import { redirect } from "next/navigation";

export default function OnboardingPage() {
  // In demo mode, just bounce to /me — onboarding happens inline via ProfileEditor.
  redirect("/me");
}
