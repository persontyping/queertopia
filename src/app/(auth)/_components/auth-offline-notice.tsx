import Link from "next/link";

import { AUTH_OFFLINE_MESSAGE } from "@/lib/auth/config";

type AuthOfflineNoticeProps = {
  title: string;
};

export default function AuthOfflineNotice({
  title,
}: AuthOfflineNoticeProps) {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-3xl border border-(--color-border-pb) bg-(--color-card) p-8 shadow-lg">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold text-(--color-text-light)">
          {title}
        </h1>
        <p className="font-dm-sans text-lg text-(--color-text-light)">
          {AUTH_OFFLINE_MESSAGE}
        </p>
        <p className="font-dm-sans text-sm text-(--color-text-secondary)">
          Existing signed-in sessions continue to be checked server-side. This
          only disables new login, signup, magic-link, confirmation, and invite
          entry points for now.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 font-dm-sans">
        <Link
          href="/"
          className="rounded-full border border-(--color-border-lo) px-4 py-2 transition-colors hover:bg-white/10"
        >
          Back home
        </Link>
        <Link
          href="/contact"
          className="rounded-full border border-(--color-border-lo) px-4 py-2 transition-colors hover:bg-white/10"
        >
          Contact
        </Link>
      </div>
    </section>
  );
}