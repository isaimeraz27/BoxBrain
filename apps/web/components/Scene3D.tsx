"use client";

import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Edges,
  Environment,
  Html,
  OrbitControls,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import { Suspense, useMemo } from "react";
import * as THREE from "three";
import type { ComponentPlacement3D } from "@/lib/types";
import { categoryColor, proxyImageUrl, proxyMeshUrl } from "@/lib/layout-3d";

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
      <planeGeometry args={[placement.width * 0.9, placement.height * 0.9]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function DimensionBox({ placement }: { placement: ComponentPlacement3D }) {
  const color = categoryColor(placement.category);
  const hasImage = Boolean(placement.product_image_url);

  return (
    <>
      <mesh castShadow receiveShadow>
        <boxGeometry
          args={[placement.width, placement.height, placement.depth]}
        />
        <meshStandardMaterial
          color={color}
          roughness={0.35}
          metalness={0.2}
        />
        <Edges color="#cbd5e1" threshold={12} />
      </mesh>
      {hasImage && placement.product_image_url && (
        <Suspense fallback={null}>
          <ProductImageFace placement={placement} url={placement.product_image_url} />
        </Suspense>
      )}
    </>
  );
}

function ScaledGlbMesh({ placement }: { placement: ComponentPlacement3D }) {
  const { scene } = useGLTF(proxyMeshUrl(placement.mesh_url!));
  const scaled = useMemo(() => {
    const clone = scene.clone(true);
    // useGLTF scene types can differ from local THREE typings in the workspace layout.
    const box = new THREE.Box3().setFromObject(clone as unknown as THREE.Object3D);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    clone.scale.set(
      placement.width / (size.x || 1),
      placement.height / (size.y || 1),
      placement.depth / (size.z || 1),
    );
    return clone;
  }, [scene, placement.width, placement.height, placement.depth]);

  return (
    <primitive
      object={scaled as unknown as THREE.Object3D}
      castShadow
      receiveShadow
    />
  );
}

function ComponentVisual({ placement }: { placement: ComponentPlacement3D }) {
  const useMesh = Boolean(placement.mesh_url);

  return (
    <group position={[placement.x, placement.y, placement.z]}>
      {useMesh && placement.mesh_url ? (
        <Suspense fallback={<DimensionBox placement={placement} />}>
          <ScaledGlbMesh placement={placement} />
        </Suspense>
      ) : (
        <DimensionBox placement={placement} />
      )}
      <Html
        center
        distanceFactor={10}
        position={[0, placement.height / 2 + 0.025, 0]}
        style={{
          pointerEvents: "none",
          fontSize: "11px",
          fontWeight: 600,
          color: "#f1f5f9",
          background: "rgba(15,23,42,0.88)",
          padding: "4px 8px",
          borderRadius: "6px",
          whiteSpace: "nowrap",
          maxWidth: "160px",
          overflow: "hidden",
          textOverflow: "ellipsis",
          border: "1px solid rgba(148,163,184,0.25)",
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
    <mesh receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshPhysicalMaterial
        color="#1e293b"
        transparent
        opacity={0.12}
        roughness={0.2}
        metalness={0.05}
        transmission={0.15}
        thickness={0.02}
      />
      <Edges color="#64748b" lineWidth={1} />
    </mesh>
  );
}

function SceneContent({
  enclosureSize,
  placements,
  maxDim,
}: {
  enclosureSize: [number, number, number];
  placements: ComponentPlacement3D[];
  maxDim: number;
}) {
  return (
    <>
      <color attach="background" args={["#09090b"]} />
      <fog attach="fog" args={["#09090b", maxDim * 4, maxDim * 12]} />
      <ambientLight intensity={0.45} />
      <directionalLight
        castShadow
        position={[maxDim * 2, maxDim * 4, maxDim * 2]}
        intensity={1.25}
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-maxDim, maxDim * 2, -maxDim]} intensity={0.4} />
      <Environment preset="city" />

      <EnclosureShell size={enclosureSize} />
      {placements.map((p) => (
        <ComponentVisual key={p.id} placement={p} />
      ))}

      <ContactShadows
        position={[0, -enclosureSize[1] / 2 + 0.001, 0]}
        opacity={0.45}
        scale={maxDim * 4}
        blur={2.5}
        far={maxDim * 2}
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.06}
        minDistance={maxDim * 1.2}
        maxDistance={maxDim * 8}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2.15}
        target={[0, 0, 0]}
      />
    </>
  );
}

export function Scene3D({
  enclosureSize,
  placements,
}: {
  enclosureSize: [number, number, number];
  placements: ComponentPlacement3D[];
}) {
  const maxDim = Math.max(...enclosureSize, 0.25);
  const cameraPos: [number, number, number] = [
    maxDim * 2.4,
    maxDim * 1.85,
    maxDim * 2.4,
  ];

  return (
    <div className="relative h-full w-full min-h-[420px] rounded-lg border border-white/10 bg-zinc-950 shadow-inner">
      <Canvas
        shadows
        camera={{ position: cameraPos, fov: 38, near: 0.01, far: maxDim * 20 }}
        gl={{ antialias: true, alpha: false }}
      >
        <SceneContent
          enclosureSize={enclosureSize}
          placements={placements}
          maxDim={maxDim}
        />
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[11px] text-slate-500">
        Isometric assembly preview · drag to orbit · not CAD-accurate packing
      </p>
    </div>
  );
}
