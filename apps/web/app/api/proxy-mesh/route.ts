import { NextResponse } from "next/server";

const ALLOWED = /^https?:\/\//i;
const MAX_BYTES = 25_000_000;

/** Proxy GLB/OBJ downloads for Three.js (avoids CORS on Meshy CDN URLs). */
export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url");
  if (!url || !ALLOWED.test(url)) {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  try {
    const res = await fetch(url, {
      headers: { Accept: "model/gltf-binary,*/*" },
      redirect: "follow",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Upstream ${res.status}` },
        { status: 502 },
      );
    }

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Model too large" }, { status: 413 });
    }

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "model/gltf-binary",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Fetch failed" },
      { status: 502 },
    );
  }
}
