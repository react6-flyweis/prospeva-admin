import { SignUpPage } from "@/components/auth/auth-pages";

// Account from a staff invitation: always available. Sign-up without an invitation is /register.
export default function Page() {
  return <SignUpPage invitation />;
}
