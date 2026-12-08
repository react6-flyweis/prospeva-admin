import { Suspense } from "react";
import { ResetPasswordPage } from "@/components/auth/auth-pages";

// Suspense: the page reads ?account= from the URL.
export default function Page() {
  return (
    <Suspense>
      <ResetPasswordPage />
    </Suspense>
  );
}
