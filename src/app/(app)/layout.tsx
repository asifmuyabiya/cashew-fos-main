import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { OfflineProvider } from "@/providers/offline-provider";
import { FcmProvider } from "@/providers/fcm-provider";
import { OfflineBanner } from "@/components/common/offline-banner";
import { InstallPrompt } from "@/components/common/install-prompt";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireUser();
  return (
    <div className="flex min-h-dvh">
      <OfflineProvider /><FcmProvider />
      <AppSidebar role={ctx.role} />
      <div className="flex flex-1 flex-col">
        <OfflineBanner />
        <AppTopbar logoutAction={logoutAction} />
        <main className="flex-1 overflow-y-auto bg-muted/20 pb-20 sm:pb-0">{children}</main>
        <MobileNav />
      </div>
      <InstallPrompt />
    </div>
  );
}
