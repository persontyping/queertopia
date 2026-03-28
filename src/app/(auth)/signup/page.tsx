import AuthOfflineNotice from "../_components/auth-offline-notice";

import { AUTH_ENABLED } from "@/lib/auth/config";

import SignupForm from "./_components/signup-form";

export default function SignupPage() {
  if (!AUTH_ENABLED) {
    return <AuthOfflineNotice title="Sign up is offline" />;
  }

  return (

      <SignupForm /> 
   
  );
}
