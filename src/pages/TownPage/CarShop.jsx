import { Suspense, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial, OrbitControls } from '@react-three/drei'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { Check, Gauge, Loader2, Sparkles, Timer, TrendingUp, X } from 'lucide-react'
import { playSound } from '@/shared/lib/sound/gameSounds'
import { useTownActions } from '@/entities/town/model/store'
import { CAR_COLORS, CAR_COLOR_NAMES, CAR_MODELS, CAR_TIERS, formatMoney } from '@/shared/config/town'
import { Car } from '@/pages/TownPage/scene/Car'

const TOP_SPEED = Math.max(...CAR_MODELS.map((c) => c.maxSpeed))

/** Slowly spinning turntable; the car "drops in" with a little bounce when the model changes. */
function Turntable({ model, color }) {
  const spin = useRef(null)
  const pop = useRef(null)
  const born = useRef({ model: null, at: 0 })
  useFrame((state, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.35
    if (pop.current) {
      if (born.current.model !== model) born.current = { model, at: state.clock.elapsedTime }
      const t = Math.min(1, (state.clock.elapsedTime - born.current.at) / 0.6)
      const e = 1 - Math.pow(1 - t, 3)
      pop.current.position.y = (1 - e) * 0.8
      pop.current.scale.setScalar(0.85 + e * 0.15)
    }
  })
  return (
    <group ref={spin}>
      <mesh position-y={0.04} receiveShadow>
        <cylinderGeometry args={[3.4, 3.5, 0.08, 64]} />
        <meshStandardMaterial color="#1a1f29" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position-y={0.085} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[3.3, 3.4, 64]} />
        <meshBasicMaterial color="#60a5fa" toneMapped={false} />
      </mesh>
      <group ref={pop} position-y={0.09}>
        <Car model={model} color={color} />
      </group>
    </group>
  )
}

function Showroom({ model, color }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [6, 2.4, 6.5], fov: 34 }} gl={{ antialias: true }}>
      <color attach="background" args={['#0a0d14']} />
      <fog attach="fog" args={['#0a0d14', 13, 28]} />
      <ambientLight intensity={0.15} />
      <spotLight position={[0, 9, 0]} angle={0.55} penumbra={0.9} intensity={160} castShadow shadow-mapSize={[2048, 2048]} />
      <spotLight position={[7, 4, 5]} angle={0.5} penumbra={1} intensity={70} color="#ffe4c4" />
      <spotLight position={[-7, 3, -5]} angle={0.5} penumbra={1} intensity={60} color="#93c5fd" />
      {/* studio softboxes: these are what the paint and glass reflect */}
      <Environment resolution={512} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#bfdbfe" position={[0, 2, -8]} scale={[12, 3, 1]} />
        <Lightformer form="ring" intensity={3} color="#fde68a" position={[0, 3, 8]} scale={3} />
      </Environment>

      <Suspense fallback={null}>
        <Turntable model={model} color={color} />
      </Suspense>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[60, 60]} />
        <MeshReflectorMaterial
          blur={[300, 80]}
          resolution={1024}
          mixBlur={1}
          mixStrength={28}
          roughness={0.9}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0e1117"
          metalness={0.6}
        />
      </mesh>
      <OrbitControls enablePan={false} minDistance={5.5} maxDistance={12} minPolarAngle={0.5} maxPolarAngle={Math.PI / 2.08} target={[0, 0.7, 0]} />
    </Canvas>
  )
}

function SpecBar({ icon: Icon, label, value, frac, color }) {
  return (
    <div>
      <div>
        <span>
          <Icon /> {label}
        </span>
        <span>{value}</span>
      </div>
      <div>
        <motion.div  style={{ background: color }} animate={{ width: `${Math.max(4, frac * 100)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </div>
    </div>
  )
}

export function CarShop({ town, onClose }) {
  const actions = useTownActions()
  const current = town.me.car
  const [model, setModel] = useState(current?.model ?? 'sedan')
  const [color, setColor] = useState(current?.color ?? CAR_COLORS[6])
  const [busy, setBusy] = useState(false)
  const hasPlot = town.plots.some((p) => p.ownerId === town.me.id)
  const car = CAR_MODELS.find((c) => c.id === model)
  const tier = CAR_TIERS[car.tier]
  const tradeIn = current ? Math.round((CAR_MODELS.find((c) => c.id === current.model)?.price ?? 0) / 2) : 0
  const same = current?.model === model
  const unchanged = same && current?.color === color
  const cost = same ? 500 : car.price - tradeIn // negative = downgrade refund
  const zeroTo100 = 27.8 / car.accel

  const buy = async () => {
    setBusy(true)
    try {
      await actions.buyCar(model, color)
      playSound('engine')
      toast.success(same ? "Mashina yangi rangda! 🎨" : `${car.name} hovlingizda! 🔑`)
      onClose()
    } catch (err) {
      toast.error(err?.data ?? 'Xatolik yuz berdi')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 10 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* showroom */}
        <div>
          <Showroom model={model} color={color} />
          <div>
            <AnimatePresence mode="wait">
              <motion.div key={model} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
                <span  style={{ background: tier.color }}>
                  {car.tier}
                </span>
                <h3>{car.name}</h3>
                <p>{car.desc}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <p>
            {CAR_COLOR_NAMES[color] ?? ''} • aylantirish uchun suring
          </p>
        </div>

        {/* configurator */}
        <div>
          <div>
            <p>
              <Sparkles /> Avtosalon
            </p>
            <button type="button" onClick={onClose} aria-label="Yopish">
              <X />
            </button>
          </div>

          <div>
            {CAR_MODELS.map((c) => {
              const owned = current?.model === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    playSound('select')
                    setModel(c.id)
                  }}
                >
                  <span  style={{ background: CAR_TIERS[c.tier].color }} />
                  <p>{c.name}</p>
                  <p>{c.tier}</p>
                  <p>{formatMoney(c.price)}</p>
                  {owned && (
                    <span>SIZDA</span>
                  )}
                </button>
              )
            })}
          </div>

          <div>
            <SpecBar icon={Gauge} label="Maks. tezlik" value={`${Math.round(car.maxSpeed * 3.6)} km/soat`} frac={car.maxSpeed / TOP_SPEED} color="#60a5fa" />
            <SpecBar icon={Timer} label="0–100 km/soat" value={`${zeroTo100.toFixed(1)} s`} frac={(1 / zeroTo100) / (19 / 27.8)} color="#f59e0b" />
            <SpecBar icon={TrendingUp} label="Taksi daromadi" value={car.fareBonus ? `+${Math.round(car.fareBonus * 100)}%` : 'oddiy'} frac={car.fareBonus / 0.6} color="#22c55e" />
          </div>

          <div>
            <p>Rang • {CAR_COLOR_NAMES[color]}</p>
            <div>
              {CAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={CAR_COLOR_NAMES[c]}
                  aria-label={CAR_COLOR_NAMES[c]}
                  onClick={() => setColor(c)}
                  style={{ background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.55), ${c} 45%, ${c})` }}
                >
                  {color === c && <Check  strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>

          <div>
            {current && !same && (
              <p>
                Eski mashinangiz {formatMoney(tradeIn)} ga hisobga olinadi.
              </p>
            )}
            <motion.button
              type="button"
              onClick={buy}
              disabled={!hasPlot || busy || unchanged || town.me.money < cost}
              whileTap={{ scale: 0.97 }}
            >
              {busy ? <Loader2 /> : '🔑'}
              {unchanged ? 'Bu mashina sizda bor' : same ? `Rangini o'zgartirish • ${formatMoney(cost)}` : cost >= 0 ? `Sotib olish • ${formatMoney(cost)}` : `Almashtirish • +${formatMoney(-cost)} qaytadi`}
            </motion.button>
            {!hasPlot && <p>Mashina qo'yish uchun avval hovli sotib oling</p>}
            {hasPlot && !unchanged && town.me.money < cost && (
              <p>Yana {formatMoney(cost - town.me.money)} kerak — taksida ishlang!</p>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
