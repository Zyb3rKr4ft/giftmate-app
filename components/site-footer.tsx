import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rose-100 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-slate-500">Find your GiftMate. Gift someone. Feel loved.</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-600">
          <Link href="/events" className="hover:text-rose">Browse events</Link>
          <Link href="/privacy" className="hover:text-rose">Privacy</Link>
          <Link href="/terms" className="hover:text-rose">Terms</Link>
          <span>© {new Date().getFullYear()} The Creative Qube Studios</span>
        </div>
      </div>
    </footer>
  );
}
