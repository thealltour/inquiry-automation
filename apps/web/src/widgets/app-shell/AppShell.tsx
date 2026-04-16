import { BottomNav } from "@/shared/ui/BottomNav";
import { TopBar } from "@/shared/ui/TopBar";
import { SafeAreaLayout } from "@/widgets/app-shell/SafeAreaLayout";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaLayout>
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col bg-[var(--app-bg)]">
        <TopBar />
        <main className="flex-1 pb-[calc(6rem+var(--safe-bottom))]">{children}</main>
        <BottomNav />
      </div>
    </SafeAreaLayout>
  );
}
