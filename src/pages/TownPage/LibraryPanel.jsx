import { motion } from 'framer-motion'
import { BookOpen, GraduationCap, Loader2, Sparkles, Target, X } from 'lucide-react'
import { useLearningProfile } from '@/entities/town/model/store'
import { LEARN, formatMoney } from '@/shared/config/town'

const SOURCE = {
  assigned: { label: 'Ustoz bergan' },
  level: { label: 'Darajangizga mos' },
  preset: { label: 'Tayyor savollar' },
  own: { label: 'Sizning mavzuingiz' },
}

function masteryTone(m) {
  if (m >= 0.8) return { label: "O'zlashtirildi" }
  if (m >= 0.4) return { label: "O'rganilmoqda" }
  if (m > 0) return { label: 'Boshlandi' }
  return { label: 'Yangi' }
}

/** Library entrance: the student's level and topics, each with how much they've mastered.
 * Start the recommended mixed set, or practise one topic. */
export function LibraryPanel({ onStart, onClose }) {
  const profile = useLearningProfile()
  const topics = profile?.topics ?? []
  const totalQ = topics.reduce((s, t) => s + t.total, 0)
  const mastered = topics.reduce((s, t) => s + t.mastered, 0)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div>
            <div>
              <p>
                <BookOpen /> Kutubxona
              </p>
              <p>
                Savol yeching — yangi savol {formatMoney(LEARN.NEW_REWARD)}, takror {formatMoney(LEARN.REPEAT_REWARD)}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Yopish">
              <X />
            </button>
          </div>

          {profile === undefined ? (
            <div>
              <Loader2 />
            </div>
          ) : (
            <>
              <div>
                <div>
                  <p>Yo'nalish</p>
                  <p>{profile.directionLabel}</p>
                </div>
                <div>
                  <p>Darajangiz</p>
                  <p>{profile.role === 'student' ? `${Math.max(1, profile.lesson)}-dars` : 'Ustoz'}</p>
                </div>
                <div>
                  <p>O'zlashtirildi</p>
                  <p>
                    {mastered}/{totalQ}
                  </p>
                </div>
              </div>
              {profile.groupName && (
                <p>
                  <GraduationCap /> {profile.groupName} guruhi — savollar guruhingiz darajasi va ustoz bergan mavzulardan tanlanadi
                </p>
              )}
              <button
                type="button"
                onClick={() => onStart()}
                disabled={!topics.length}
              >
                <Sparkles /> Tavsiya: aralash mashq ({LEARN.LIBRARY_QUESTIONS} savol)
              </button>
            </>
          )}
        </div>

        {profile && (
          <div>
            <p>Mavzularingiz</p>
            {topics.length === 0 && (
              <p>Hali mavzu yo'q — ustozingizdan guruhga test biriktirishni so'rang.</p>
            )}
            {topics.map((t) => {
              const tone = masteryTone(t.mastery)
              const src = SOURCE[t.source] ?? SOURCE.level
              return (
                <div key={t.key}>
                  <div>
                    <div>
                      <p>{t.title}</p>
                      {t.current && (
                        <span>
                          <Target /> Hozirgi mavzu
                        </span>
                      )}
                      <span>{src.label}</span>
                    </div>
                    <div>
                      <div>
                        <motion.div  initial={{ width: 0 }} animate={{ width: `${Math.round(t.mastery * 100)}%` }} />
                      </div>
                      <span>
                        {tone.label} • {t.mastered}/{t.total}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStart(t.key)}
                  >
                    Mashq
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
