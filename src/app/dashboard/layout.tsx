import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DevBanner } from "@/components/dev-banner";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen flex flex-col">
      <DevBanner />
      <header className="border-b border-border bg-card sticky top-0 z-30">
        <nav className="mx-auto max-w-7xl px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
              <Logo />
              <span>QRGen</span>
            </Link>
            <div className="flex items-center gap-1 text-sm">
              <Link href="/dashboard" className="px-3 py-1.5 rounded-lg hover:bg-border/50">
                I miei QR code
              </Link>
              <Link href="/dashboard/new" className="px-3 py-1.5 rounded-lg hover:bg-border/50">
                Crea
              </Link>
              <Link href="/dashboard/bulk" className="px-3 py-1.5 rounded-lg hover:bg-border/50">
                Bulk CSV
              </Link>
              {session.user.role === "admin" && (
                <Link href="/admin" className="px-3 py-1.5 rounded-lg hover:bg-border/50 text-accent font-medium">
                  Admin
                </Link>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted hidden sm:inline">{session.user.email}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button className="btn btn-secondary" type="submit">
                Esci
              </button>
            </form>
          </div>
        </nav>
      </header>
      <main className="flex-1 mx-auto max-w-7xl w-full px-6 py-8">{children}</main>
    </div>
  );
}

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="14" width="3" height="3" fill="currentColor" />
      <rect x="18" y="18" width="3" height="3" fill="currentColor" />
      <rect x="14" y="18" width="3" height="3" fill="currentColor" />
      <rect x="18" y="14" width="3" height="3" fill="currentColor" />
    </svg>
  );
}
