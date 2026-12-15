import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';

interface InviteNotFoundProps {
  inviteCode?: string;
}

export default function InviteNotFound({ inviteCode }: InviteNotFoundProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center px-4 py-12">
      <div className="royal-card w-full rounded-3xl p-7 text-center sm:p-9">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6B0F1A]/10 text-[#6B0F1A]">
          <SearchX className="h-7 w-7" />
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold text-[#4A0810] sm:text-3xl">
          Invitation Not Found
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-[#2B1810]/80">
          {inviteCode ? (
            <>
              We could not find an invitation matching code{' '}
              <span className="rounded bg-[#F5EBD6] px-2 py-0.5 font-mono text-xs font-semibold text-[#6B0F1A]">
                {inviteCode}
              </span>
              . Please verify your link or enter your invite code again.
            </>
          ) : (
            'Please verify your wedding invitation link or enter your invite code on the welcome page.'
          )}
        </p>

        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B0F1A] px-5 py-3 text-sm font-semibold text-[#FDF8F0] transition hover:bg-[#4A0810]"
          >
            <ArrowLeft className="h-4 w-4 text-[#D4AF37]" />
            Enter Another Invite Code
          </Link>
        </div>
      </div>
    </main>
  );
}
