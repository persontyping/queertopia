import AuthOfflineNotice from "../_components/auth-offline-notice";

import { AUTH_ENABLED } from "@/lib/auth/config";

import LoginForm from "./_components/login-form";

export default function LoginPage() {
  if (!AUTH_ENABLED) {
    return <AuthOfflineNotice title="Log in is offline" />;
  }

  return (
    <section>
      <LoginForm />
    </section>
  );
}
