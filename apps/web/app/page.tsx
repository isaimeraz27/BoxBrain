"use client";

import dynamic from "next/dynamic";

// The whole app is a stateful client SPA (forms, CSS-3D viewport that touches
// document). Load it client-only to avoid SSR hydration/`document` issues.
const App = dynamic(() => import("@/App"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-slate-500">
      Loading BoxBrain…
    </div>
  ),
});

export default function Page() {
  return <App />;
}
