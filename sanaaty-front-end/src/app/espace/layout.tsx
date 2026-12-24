import type { ReactNode } from "react";
import { EspaceNav } from "@/components/espace/EspaceNav";
import { readSession } from "@/lib/session";

export default async function EspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await readSession();
  if (!session) {
    // Each protected page calls loadEspace/loadAdmin to redirect with its own next path.
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <EspaceNav role={session.user.role} />
      {children}
    </div>
  );
}
