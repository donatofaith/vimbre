import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PointMaterial } from '@react-three/drei/core/PointMaterial.js'
import { CatmullRomCurve3, Vector3 } from 'three'
import type { Group, MeshStandardMaterial } from 'three'
import type { MotionValue } from 'motion/react'

const outline = new CatmullRomCurve3([
  [-.64, -.9], [.64, -.9], [.9, -.64], [.9, .64],
  [.64, .9], [-.64, .9], [-.9, .64], [-.9, -.64],
].map(([x, y]) => new Vector3(x, y, 0)), true)
const stream = new CatmullRomCurve3([
  new Vector3(-.86, -.31, .03), new Vector3(-.31, -.22, .06),
  new Vector3(.24, -.01, .06), new Vector3(.86, .35, .03),
])
const particles = new Float32Array(Array.from({ length: 32 }, (_, index) => {
  const angle = index * 2.39996
  const distance = 1.15 + (index % 5) * .27
  return [Math.cos(angle) * distance, Math.sin(angle) * distance, (index % 7) * .2 - .7]
}).flat())

function Extraction({ progress, visible }: { progress: MotionValue<number>; visible: boolean }) {
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    if (!visible) return
    invalidate()
    const timer = window.setInterval(invalidate, 150)
    return () => window.clearInterval(timer)
  }, [invalidate, visible])
  const glyph = useRef<Group>(null)
  const points = useRef<Group>(null)
  const material = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    const value = progress.get()
    const extraction = Math.max(0, 1 - Math.abs(value - .34) * 3.15)
    const time = clock.elapsedTime
    if (glyph.current) {
      glyph.current.rotation.set(-.23 + extraction * .12, Math.sin(time * .33) * .1 + extraction * .37, -.12)
      glyph.current.scale.setScalar(.72 + extraction * .27)
    }
    if (points.current) points.current.rotation.z = time * .022
    if (material.current) material.current.opacity = .12 + extraction * .65
  })
  return <>
    <ambientLight intensity={1.5} />
    <directionalLight position={[2, 3, 4]} intensity={2.3} color="#b8e2ff" />
    <group ref={glyph}>
      <mesh>
        <tubeGeometry args={[outline, 48, .043, 5, true]} />
        <meshStandardMaterial ref={material} color="#2f80ed" emissive="#1e6ed7" emissiveIntensity={.62} transparent />
      </mesh>
      <mesh>
        <tubeGeometry args={[stream, 20, .022, 4, false]} />
        <meshBasicMaterial color="#75c0fc" transparent opacity={.55} />
      </mesh>
    </group>
    <group ref={points}>
      <points>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles, 3]} /></bufferGeometry>
        <PointMaterial color="#72abed" size={.043} transparent opacity={.55} depthWrite={false} />
      </points>
    </group>
  </>
}

export default function HeroExtractionScene({ progress, visible }: { progress: MotionValue<number>; visible: boolean }) {
  return <div className="vh-story-webgl" aria-hidden="true">
    <Canvas dpr={[1, 1.25]} frameloop={visible ? 'demand' : 'never'} gl={{ alpha: true, antialias: false }}
      camera={{ position: [0, 0, 4.8], fov: 47 }}>
      <Extraction progress={progress} visible={visible} />
    </Canvas>
  </div>
}
