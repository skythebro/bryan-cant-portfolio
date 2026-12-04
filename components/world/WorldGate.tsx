"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

// The 3D bundle only loads here, after we know the browser can run it.
const World = dynamic(() => import("./World"), {
  ssr: false,
  loading: () => <Loading />,
});

function Loading() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#100e0c]">
      <div className="flex flex-col items-center gap-4">
        <span className="h-16 w-[3px] animate-pulse rounded-full bg-primary shadow-[0_0_24px_4px_oklch(0.82_0.13_75/0.45)]" />
        <p className="text-sm text-muted-foreground">Opening the hall…</p>
      </div>
    </div>
  );
}

type Check = "pending" | "ok" | "no-webgl" | "reduced-motion";

function detect(): Check {
  try {
    const c = document.createElement("canvas");
    if (!c.getContext("webgl2")) return "no-webgl";
  } catch {
    return "no-webgl";
  }
  const params = new URLSearchParams(location.search);
  if (params.has("force")) return "ok";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "reduced-motion";
  return "ok";
}

export function WorldGate() {
  const [check, setCheck] = useState<Check>("pending");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- needs the browser, runs once
  useEffect(() => setCheck(detect()), []);

  if (check === "pending") return <Loading />;
  if (check === "ok") return <World />;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background p-6">
      <div className="max-w-md text-center">
        <p className="text-lg text-foreground">
          {check === "no-webgl"
            ? "Your browser can't show the 3D version of this site."
            : "Your device asks for reduced motion, so I didn't open the 3D version."}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Everything in it is also on the plain page.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Go to the plain page
          </Link>
          {check === "reduced-motion" ? (
            <button
              type="button"
              onClick={() => setCheck("ok")}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-5 text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open it anyway
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
