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
    <div className="min-h-screen bg-[#FAF8F5] text-[#0B192C] dark:bg-[#07111E] dark:text-[#FAF8F5]">
      <header className="border-b border-[#E6DFD3] bg-white dark:border-slate-800 dark:bg-[#0B192C]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B192C] hover:text-[#C59B27] hover:underline dark:text-[#FAF8F5]"
          >
            <ArrowLeft className="h-4 w-4 text-[#C59B27]" />
            <span>Back to AdmissionSarthi AI</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C]/65 dark:text-[#FAF8F5]/70">
            <ShieldCheck className="h-4 w-4 text-[#C59B27]" />
            Updated: {updatedAt}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <article className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#132743] sm:p-8">
          <h1 className="text-2xl font-bold text-[#0B192C] dark:text-white">
            {title}
          </h1>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#0B192C]/80 dark:text-[#FAF8F5]/85">
            {children}
          </div>
        </article>
      </main>
    </div>
  );
}
