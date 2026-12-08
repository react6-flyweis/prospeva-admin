import { notFound } from "next/navigation";
import { SignUpPage } from "@/components/auth/auth-pages";
import { SIGNUP_ENABLED } from "@/lib/features";

// Sign-up without an invitation stays hidden unless NEXT_PUBLIC_ENABLE_SIGNUP=true.
export default function Page() {
  if (!SIGNUP_ENABLED) notFound();
  return <SignUpPage invitation={false} />;
}
