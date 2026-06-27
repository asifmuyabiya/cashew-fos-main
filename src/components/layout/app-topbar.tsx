"use client";
export function AppTopbar({ logoutAction }: { logoutAction: () => Promise<void> }) {
  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-4">
      <div className="text-sm font-medium md:hidden">Cashew FOS</div>
      <div className="ml-auto">
        <form action={logoutAction}><button className="text-sm text-muted-foreground hover:text-foreground">Sign out</button></form>
      </div>
    </header>
  );
}
