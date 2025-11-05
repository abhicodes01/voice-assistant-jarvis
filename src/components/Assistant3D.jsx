import { Canvas, useFrame } from "@react-three/fiber";
import { Sphere, Stars } from "@react-three/drei";
import { motion } from "framer-motion";
import { useRef } from "react";
import * as THREE from "three";

function GlowingSphere({ listening, responding }) {
  const meshRef = useRef();

  // Rotate slowly for a living feel
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.004;
      meshRef.current.rotation.x += 0.002;
    }
  });

  // Dynamic colors for states
  const color = responding
    ? new THREE.Color("#00ffaa")
    : listening
    ? new THREE.Color("#00aaff")
    : new THREE.Color("#7b2ff7");

  return (
    <Sphere ref={meshRef} args={[1.5, 64, 64]}>
      <shaderMaterial
        attach="material"
        uniforms={{
          uColor: { value: color },
          uTime: { value: 0 },
        }}
        vertexShader={`
          varying vec3 vNormal;
          void main() {
            vNormal = normal;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec3 vNormal;
          uniform vec3 uColor;
          void main() {
            float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
            gl_FragColor = vec4(uColor * intensity, 1.0);
          }
        `}
      />
    </Sphere>
  );
}

export default function Assistant3D({ listening, responding }) {
  return (
    <div className="relative w-[400px] h-[300px]">
      {/* Floating animation container */}
      <motion.div
        animate={{
          scale: listening || responding ? [1, 1.1, 1] : [1],
          y: listening || responding ? [0, -10, 0] : [0],
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-0"
      >
        <Canvas camera={{ position: [0, 0, 5] }}>
          <ambientLight intensity={0.8} />
          <pointLight position={[10, 10, 10]} intensity={1.5} />
          <GlowingSphere listening={listening} responding={responding} />
        </Canvas>
      </motion.div>

      {/* Glow effect behind */}
      <motion.div
        className="absolute -inset-10 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at center, rgba(39,139,230,0.5), transparent)",
        }}
        animate={{
          opacity: listening || responding ? [0.4, 0.8, 0.4] : [0.3],
        }}
        transition={{ duration: 2, repeat: Infinity }}
      />
    </div>
  );
}
