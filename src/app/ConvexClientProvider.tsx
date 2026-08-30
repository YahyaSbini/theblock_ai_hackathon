"use client";

import { ReactNode, useMemo } from "react";
import { ConvexProvider, ConvexReactClient } from "convex/react";

export default function ConvexClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  const client = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL;
    return url ? new ConvexReactClient(url) : null;
  }, []);

  if (!client) {
    return (
      <div className="flex h-dvh items-center justify-center p-8">
        <div className="max-w-sm rounded-[16px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] p-5 text-[13px] text-[#B91C1C]">
          <p className="font-semibold">Loopi can&apos;t reach its backend.</p>
          <p className="mt-1 text-[#7F1D1D]">
            Set <code>NEXT_PUBLIC_CONVEX_URL</code> in <code>.env.local</code>,
            then restart the dev server.
          </p>
        </div>
      </div>
    );
  }
  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
