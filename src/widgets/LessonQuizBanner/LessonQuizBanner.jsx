import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Play } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { useActiveLessonQuizForMe } from '@/entities/lesson-quiz/model/store'
import { LESSON_QUIZ, ROUTES } from '@/shared/config/constants'
import { isMobileDevice } from '@/shared/lib/device'

/** Student-only strip on every page while the lesson Q&A is open and they haven't finished
 * it. The sound + toast come from the notification bell (a `lesson_quiz` notification). */
export function LessonQuizBanner() {
  const quiz = useActiveLessonQuizForMe()
  const { pathname } = useLocation()
  const onQuizPage = pathname === ROUTES.LESSON_QUIZ
  const pending = quiz && quiz.myStatus !== 'done'

  return (
    <AnimatePresence>
      {pending && !onQuizPage && (
        <motion.div key="lesson-quiz" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mb-4">
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <Badge variant="warning">Darsda</Badge>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-fg">Savol-javob: {quiz.title}</p>
              <p className="truncate text-xs text-muted">
                {isMobileDevice()
                  ? 'Faqat kompyuterda ochiladi — kompyuterdan kiring.'
                  : quiz.myStatus === 'active'
                  ? 'Boshlagansiz, vaqt ketmoqda.'
                  : `${LESSON_QUIZ.QUESTION_COUNT} ta savol, har biriga ${quiz.secondsPerQuestion} soniya.`}
              </p>
            </div>
            <Button asChild size="sm">
              <Link to={ROUTES.LESSON_QUIZ}>
                <Play /> {quiz.myStatus === 'active' ? 'Davom etish' : 'Boshlash'}
              </Link>
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
