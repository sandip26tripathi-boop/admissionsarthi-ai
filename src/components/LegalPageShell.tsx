import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

interface LegalPageShellProps {
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}

export function LegalPageShell({
  title,
  updatedAt,
  children,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      <header className="border-b border-[#E5D9C5] bg-[#FFFDF9] dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-semibold text-[#2C1810] hover:text-[#B47B2B] hover:underline dark:text-[#F6F1E7]"
          >
            <ArrowLeft className="h-4 w-4 text-[#B47B2B]" />
            <span>Back to AdmissionSarthi AI</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
            <ShieldCheck className="h-4 w-4 text-[#1E6B52]" />
            Updated: {updatedAt}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <article className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-10">
          <h1 className="text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-3xl">
            {title}
          </h1>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
            {children}
          </div>
        </article>
      </main>
    </div>
  );
}
