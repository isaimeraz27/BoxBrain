"use client";

import { Canvas } from "@react-three/fiber";
import { Edges, Html, OrbitControls, useTexture } from "@react-three/drei";
import { Suspense } from "react";
import type { ComponentPlacement3D } from "@/lib/types";
import { categoryColor, proxyImageUrl } from "@/lib/layout-3d";

function ProductImageFace({
  placement,
  url,
}: {
  placement: ComponentPlacement3D;
  url: string;
}) {
  const texture = useTexture(proxyImageUrl(url));
  const faceZ = placement.depth / 2 + 0.001;

  return (
    <mesh position={[0, 0, faceZ]}>
      <planeGeometry args={[placement.width * 0.92, placement.height * 0.92]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function TexturedBox({ placement }: { placement: ComponentPlacement3D }) {
  const color = categoryColor(placement.category as never);
  const hasImage = Boolean(placement.product_image_url);

  return (
    <group position={[placement.x, placement.y, placement.z]}>
      <mesh>
        <boxGeometry
          args={[placement.width, placement.height, placement.depth]}
        />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.15} />
        <Edges color="#94a3b8" threshold={15} />
      </mesh>
      {hasImage && placement.product_image_url && (
        <Suspense fallback={null}>
          <ProductImageFace placement={placement} url={placement.product_image_url} />
        </Suspense>
      )}
      <Html
        center
        distanceFactor={8}
        position={[0, placement.height / 2 + 0.02, 0]}
        style={{
          pointerEvents: "none",
          fontSize: "10px",
          color: "#e2e8f0",
          background: "rgba(15,20,25,0.85)",
          padding: "2px 6px",
          borderRadius: "4px",
          whiteSpace: "nowrap",
          maxWidth: "140px",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {placement.name}
      </Html>
    </group>
  );
}

function EnclosureShell({ size }: { size: [number, number, number] }) {
  const [w, h, d] = size;
  return (
    <mesh>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color="#334155"
        transparent
        opacity={0.1}
      />
      <Edges color="#64748b" />
    </mesh>
  );
}

export function Scene3D({
  enclosureSize,
  placements,
}: {
  enclosureSize: [number, number, number];
  placements: ComponentPlacement3D[];
}) {
  const maxDim = Math.max(...enclosureSize, 0.3);

  return (
    <div className="h-[420px] w-full rounded-lg border border-slate-700 bg-slate-950">
      <Canvas
        camera={{ position: [maxDim * 1.8, maxDim * 1.2, maxDim * 2], fov: 45 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={["#0f1419"]} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 8, 6]} intensity={1.1} />
        <directionalLight position={[-3, 4, -2]} intensity={0.35} />

        <EnclosureShell size={enclosureSize} />
        {placements.map((p) => (
          <TexturedBox key={p.id} placement={p} />
        ))}

        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
        <gridHelper args={[maxDim * 3, 20, "#1e293b", "#1e293b"]} />
      </Canvas>
    </div>
  );
}
