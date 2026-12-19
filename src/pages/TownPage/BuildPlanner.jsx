import { Suspense, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { Check, Loader2, X } from 'lucide-react'
import { playSound } from '@/shared/lib/sound/gameSounds'
import { useTownActions } from '@/entities/town/model/store'
import { BUILDING_KINDS, PLOT_BY_ID, PLOT_SIZES, formatMoney, plotAllows, stageCost } from '@/shared/config/town'
import { Building } from '@/pages/TownPage/scene/Buildings'
import { buildingBox } from '@/pages/TownPage/scene/buildingInfo'

/** How tall the preview model is for each kind. */
const PREVIEW_FLOORS = { house: 2, shop: 2, apartment: 8, office: 25, hotel: 12, school: 3, mall: 3, stall: 1 }

function Spin({ children }) {
  const ref = useRef(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25
  })
  return <group ref={ref}>{children}</group>
}

function Preview({ kind, design }) {
  const floors = Math.min(PREVIEW_FLOORS[kind], BUILDING_KINDS[kind].maxFloors)
  const box = buildingBox(kind, design, floors)
  const dist = Math.max(22, box.h * 1.25, box.w * 1.4)
  return (
    <Canvas key={kind} dpr={[1, 2]} camera={{ position: [dist * 0.75, Math.max(8, box.h * 0.55), dist], fov: 35 }}>
      <color attach="background" args={['#cfe3f1']} />
      <hemisphereLight args={['#e0f2fe', '#65a30d', 0.7]} />
      <directionalLight position={[20, 30, 15]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.5} position={[0, 30, -30]} scale={[80, 30, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#ffe2b8" position={[40, 15, 20]} rotation-y={-Math.PI / 3} scale={[40, 20, 1]} />
        <mesh scale={200}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshBasicMaterial color="#9cc3e6" side={1} />
        </mesh>
      </Environment>
      <Suspense fallback={null}>
        <Spin>
          <Building kind={kind} design={design} floors={floors} styleId="cream" />
        </Spin>
      </Suspense>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[Math.max(18, box.w * 0.8), 48]} />
        <meshStandardMaterial color="#8fbf6a" roughness={1} />
      </mesh>
      <OrbitControls enablePan={false} target={[0, box.h * 0.35, 0]} maxPolarAngle={Math.PI / 2.1} minDistance={10} maxDistance={dist * 2.2} />
    </Canvas>
  )
}

/** Step 1: what to build (house / shop / apartment / office). Step 2: its design.
 * Once something is built the kind is locked and only the design can change. */
export function BuildPlanner({ plotId, owned, onClose }) {
  const actions = useTownActions()
  const locked = owned.floors > 0
  const plot = PLOT_BY_ID[plotId]
  const firstOk = (id) => BUILDING_KINDS[id].designs.find((x) => plotAllows(plot, id, x.id))?.id
  const [kind, setKind] = useState(locked || owned.design ? owned.kind : (Object.keys(BUILDING_KINDS).find((id) => firstOk(id)) ?? 'house'))
  const k = BUILDING_KINDS[kind]
  const [design, setDesign] = useState(owned.kind === kind && owned.design ? owned.design : firstOk(kind))
  const [busy, setBusy] = useState(false)
  const d = k.designs.find((x) => x.id === design) ?? k.designs[0]

  const pickKind = (id) => {
    if (locked) return
    playSound('select')
    setKind(id)
    setDesign(firstOk(id))
  }

  const save = async () => {
    setBusy(true)
    try {
      await actions.setPlan(plotId, kind, d.id)
      playSound('powerUp')
      toast.success(locked ? 'Dizayn yangilandi! 🎨' : `${k.icon} ${k.name} • ${d.name} — endi 1-bosqich imtihonini topshiring!`)
      onClose()
    } catch (err) {
      toast.error(err?.data ?? 'Saqlanmadi')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}  onClick={onClose}>
      <motion.div
        initial={{ scale: 0.95, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <Preview kind={kind} design={d.id} />
          <div>
            <AnimatePresence mode="wait">
              <motion.div key={`${kind}-${d.id}`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <p>
                  {k.icon} {k.name}
                </p>
                <h3>{d.name}</h3>
                <p>{d.desc}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div>
          <div>
            <div>
              <p>{locked ? 'Dizaynni almashtirish' : 'Nima quramiz?'}</p>
              <p>
                Hovli №{plot.number} • {PLOT_SIZES[plot.size].name} ({plot.w}×{plot.d} m)
                {plot.only ? ` — ${plot.note ?? "bog'dagi joyga faqat do'kon yoki rasta quriladi"}` : plot.size === 'small' ? " — kichik hovliga faqat uy, do'kon va rasta sig'adi" : ''}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Yopish">
              <X />
            </button>
          </div>

          <div>
            {Object.entries(BUILDING_KINDS).map(([id, b]) => (
              <button
                key={id}
                type="button"
                onClick={() => pickKind(id)}
                disabled={(locked && id !== kind) || !firstOk(id)}
                title={!firstOk(id) ? (b.minW && plot.w < b.minW ? `Kamida ${b.minW} m keng hovli kerak` : `${PLOT_SIZES[plot.size].name} hovliga sig'maydi`) : undefined}
              >
                <p>{b.icon}</p>
                <p>{b.name}</p>
                <p>{b.desc}</p>
                <p>
                  {b.maxFloors} qavatgacha{b.income ? ` • ${formatMoney(b.income)}/soat har qavat` : ''}
                </p>
                {!firstOk(id) && b.minW && plot.w < b.minW && <p>Kamida {b.minW} m keng hovli kerak</p>}
              </button>
            ))}
          </div>

          <div>
            <p>Dizayn</p>
            <div>
              {k.designs.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  disabled={!plotAllows(plot, kind, x.id)}
                  onClick={() => {
                    playSound('select')
                    setDesign(x.id)
                  }}
                >
                  <p>{x.name}</p>
                  <p>{x.desc}</p>
                  {d.id === x.id && <Check  strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p>
              <b>Qanday quriladi:</b> har bosqichda imtihon topshirasiz, har bosqich +{k.step} qavat.
            </p>
            <p>
              1-bosqich narxi: <b>{formatMoney(stageCost(kind, 0))}</b>
              {k.income ? ` • Qurilgach har soatda daromad keltiradi` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={busy}
          >
            {busy ? <Loader2 /> : k.icon} {locked ? 'Dizaynni saqlash' : 'Shu loyihani tanlash'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
