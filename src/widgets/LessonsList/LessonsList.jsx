import { motion } from 'framer-motion'
import { Calendar } from 'lucide-react'
import { EmptyState } from '@/shared/ui/empty-state'
import { Badge } from '@/shared/ui/badge'
import { DeleteLessonDialog } from '@/features/manage-lessons/ui/DeleteLessonDialog'
import { DeleteAllLessonsDialog } from '@/features/manage-lessons/ui/DeleteAllLessonsDialog'
import { formatUzDate, getMonthLabel } from '@/shared/lib/date'

export function LessonsList({ lessons, coinEntries }) {
  const sorted = [...lessons].sort((a, b) => b.lessonNumber - a.lessonNumber)

  if (sorted.length === 0) {
    return <EmptyState icon={Calendar} title="Darslar yo'q" description="Hali birorta dars o'tkazilmagan." />
  }

  return (
    <div>
      <div>
        <p>{sorted.length} ta dars</p>
        <DeleteAllLessonsDialog lessons={sorted} />
      </div>
      <div>
        {sorted.map((lesson, index) => {
          const entries = coinEntries.filter((e) => e.lessonId === lesson.id)
          const total = entries.reduce((sum, e) => sum + e.value, 0)
          const studentCount = new Set(entries.map((e) => e.studentId)).size

          return (
            <motion.div
              key={lesson.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: Math.min(index * 0.02, 0.4) }}
            >
              <div>
                <div>
                  <p>
                    {lesson.lessonNumber}-dars <span>• {getMonthLabel(lesson.monthIndex)}</span>
                  </p>
                  <p>{formatUzDate(lesson.date, { withTime: true })}</p>
                </div>
              </div>
              <div>
                <Badge variant="secondary">{studentCount} o'quvchi</Badge>
                <Badge variant="coin">{total} coin</Badge>
                <DeleteLessonDialog lesson={lesson} />
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
