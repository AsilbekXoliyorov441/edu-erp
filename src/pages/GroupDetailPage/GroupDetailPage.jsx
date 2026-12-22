import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ListChecks, Users2 } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/shared/ui/tabs'
import { EmptyState } from '@/shared/ui/empty-state'
import { StudentRosterTable } from '@/widgets/StudentRosterTable/StudentRosterTable'
import { LessonSessionPanel } from '@/widgets/LessonSessionPanel/LessonSessionPanel'
import { LessonsList } from '@/widgets/LessonsList/LessonsList'
import { AttendanceHistory } from '@/widgets/AttendanceHistory/AttendanceHistory'
import { HomeworkPanel } from '@/widgets/HomeworkPanel/HomeworkPanel'
import { useGroupHomeworks } from '@/entities/homework/model/store'
import { AddStudentDialog } from '@/features/add-student/ui/AddStudentDialog'
import { RemovedStudentsList } from '@/features/restore-student/ui/RemovedStudentsList'
import { EditGroupDialog } from '@/features/edit-group/ui/EditGroupDialog'
import { DeleteGroupDialog } from '@/features/remove-group/ui/DeleteGroupDialog'
import { StartLessonDialog } from '@/features/give-coin/ui/StartLessonDialog'
import { useGroupStore } from '@/entities/group/model/store'
import { formatGroupSchedule } from '@/entities/group/model/options'
import { useStudentStore } from '@/entities/student/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useCoinEntryStore } from '@/entities/coin-entry/model/store'
import { useAttendanceStore } from '@/entities/attendance/model/store'
import { useTransactionStore } from '@/entities/transaction/model/store'
import { useTestsForGroup } from '@/entities/test-assignment/model/store'
import { useLessonQuizActions } from '@/entities/lesson-quiz/model/store'
import { lessonSessionRepo } from '@/shared/lib/storage/lessonSessionRepo'
import { useBreadcrumbStore } from '@/shared/lib/store/breadcrumbStore'
import { getGroupAttendanceOverview, getGroupStats } from '@/shared/lib/stats'
import { Kpi } from '@/shared/ui/metric'
import { attendanceTone } from '@/shared/ui/metric-tone'
import { formatUzDate, getMonthFromLessonNumber } from '@/shared/lib/date'
import { ROUTES, STUDENT_STATUS } from '@/shared/config/constants'

function GroupTestsTab({ groupId }) {
  const tests = useTestsForGroup(groupId)

  if (tests.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        title="Ulangan mavzu yo'q"
        description="Testlar bo'limida mavzu yaratib, uni shu guruhga ulashingiz mumkin."
        action={
          <Button asChild variant="outline">
            <Link to={ROUTES.TESTS}>Testlar bo'limiga o'tish</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="divide-y divide-line rounded-xl border border-line bg-surface">
      {tests.map((test) => (
        <Link
          key={test.id}
          to={ROUTES.testDetail(test.id)}
          className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-raised"
        >
          <span className="text-sm font-medium text-fg">{test.title}</span>
          <Badge variant="secondary">{test.questionCount} savol</Badge>
        </Link>
      ))}
    </div>
  )
}

export function GroupDetailPage() {
  const { groupId } = useParams()
  // From the dashboard: `?boshlash=1` opens the start dialog, `?coin=1` the coin step.
  const [params, setParams] = useSearchParams()
  const clearParams = () => setParams({}, { replace: true })
  // An open session is kept in localStorage, so leaving the page doesn't close it.
  const [restored] = useState(() => lessonSessionRepo.load(groupId))
  const [sessionActive, setSessionActive] = useState(Boolean(restored))
  const [lessonDate, setLessonDate] = useState(restored?.date ?? null)
  const [quizId, setQuizId] = useState(restored?.quizId ?? null)
  // Reopened lesson whose attendance is saved but coins are not: { lessonId, attendance }.
  const [existing, setExisting] = useState(restored?.existing ?? null)
  useEffect(() => {
    if (sessionActive && lessonDate) lessonSessionRepo.save(groupId, { date: lessonDate, quizId, existing })
  }, [groupId, sessionActive, lessonDate, quizId, existing])
  const quizActions = useLessonQuizActions()

  const groups = useGroupStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const coinEntries = useCoinEntryStore((s) => s.items)
  const transactions = useTransactionStore((s) => s.items)
  const attendance = useAttendanceStore((s) => s.items)

  const setTrail = useBreadcrumbStore((s) => s.setTrail)

  const group = groups.find((g) => g.id === groupId)
  const homeworks = useGroupHomeworks(group?.id)
  const groupLessons = lessons.filter((l) => l.groupId === group?.id)
  // Based on the highest existing lesson number, not the count — deleting lessons
  // leaves gaps, and count-based numbering would collide with a surviving lesson.
  const nextLessonNumber = groupLessons.length ? Math.max(...groupLessons.map((l) => l.lessonNumber)) + 1 : 1
  // The AI gives the "Uy vazifasi" coins only when homework was actually set on the previous
  // lesson; if none was (forgotten or not needed), the teacher grades that column by hand.
  const aiHomework = (homeworks ?? []).some((h) => h.lessonNumber === nextLessonNumber - 1)

  // The newest lesson with attendance but no teacher-given coins (class work / Q&A) yet.
  const lastLesson = groupLessons.reduce((a, l) => (!a || l.lessonNumber > a.lessonNumber ? l : a), null)
  const lastAttendance = lastLesson ? attendance.filter((a) => a.lessonId === lastLesson.id) : []
  const coinsPending =
    lastLesson &&
    lastAttendance.some((a) => a.status !== 'absent') &&
    !coinEntries.some((e) => e.lessonId === lastLesson.id && e.category !== 'uy_vazifasi')

  const openCoinStep = () => {
    setExisting({
      lessonId: lastLesson.id,
      lessonNumber: lastLesson.lessonNumber,
      attendance: lastAttendance,
      aiHomework: (homeworks ?? []).some((h) => h.lessonNumber === lastLesson.lessonNumber - 1),
    })
    setLessonDate(lastLesson.date)
    setSessionActive(true)
  }
  const wantsCoins = params.get('coin') === '1'
  useEffect(() => {
    if (!wantsCoins || !lastLesson) return
    // URL → state, once per `?coin=1` link from the dashboard.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (coinsPending && !sessionActive) openCoinStep()
    setParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsCoins, Boolean(lastLesson)])

  const groupName = group?.name
  useEffect(() => {
    setTrail(groupName ? [groupName, ...(sessionActive ? [`${nextLessonNumber}-dars baholash`] : [])] : null)
  }, [setTrail, groupName, sessionActive, nextLessonNumber])
  useEffect(() => () => setTrail(null), [setTrail])

  if (!group) {
    return (
      <EmptyState
        icon={Users2}
        title="Guruh topilmadi"
        description="Bu guruh o'chirilgan yoki mavjud emas."
        action={
          <Button asChild variant="outline">
            <Link to={ROUTES.GROUPS}>Guruhlarga qaytish</Link>
          </Button>
        }
      />
    )
  }

  const groupStudents = students.filter((s) => s.groupId === group.id && s.status === STUDENT_STATUS.ACTIVE)
  const monthIndex = getMonthFromLessonNumber(nextLessonNumber)
  const stats = getGroupStats(group, students, lessons, coinEntries)
  const att = getGroupAttendanceOverview(groupLessons, attendance)
  const removedCount = students.filter((s) => s.groupId === group.id && s.status === STUDENT_STATUS.REMOVED).length

  const closeSession = () => {
    setSessionActive(false)
    setLessonDate(null)
    setQuizId(null)
    setExisting(null)
    lessonSessionRepo.clear(group.id)
  }

  if (sessionActive) {
    return (
      <LessonSessionPanel
        group={group}
        students={groupStudents}
        stats={stats}
        nextLessonNumber={existing ? existing.lessonNumber : nextLessonNumber}
        monthIndex={existing ? getMonthFromLessonNumber(existing.lessonNumber) : monthIndex}
        date={lessonDate}
        quizId={quizId}
        aiHomework={existing ? existing.aiHomework : aiHomework}
        existing={existing}
        persistKey={group.id}
        onDone={closeSession}
        onCancel={closeSession}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link to={ROUTES.GROUPS} className="inline-flex w-fit items-center gap-1.5 text-sm text-faint transition-colors hover:text-fg">
          <ArrowLeft className="size-[15px]" aria-hidden="true" /> Guruhlar
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-fg">{group.name}</h1>
              <EditGroupDialog group={group} />
            </div>
            <p className="flex flex-wrap items-center gap-x-2 text-base text-muted">
              {formatGroupSchedule(group) ? (
                <span>{formatGroupSchedule(group)}</span>
              ) : (
                <EditGroupDialog
                  group={group}
                  trigger={
                    <button type="button" className="cursor-pointer">
                      <Badge variant="warning">
                        <AlertTriangle /> Dars kunlarini belgilang
                      </Badge>
                    </button>
                  }
                />
              )}
            </p>
          </div>
        <div className="flex flex-wrap items-center gap-2">
          <AddStudentDialog group={group} />
          <StartLessonDialog
            group={group}
            lessons={groupLessons}
            disabled={groupStudents.length === 0}
            autoOpen={params.get('boshlash') === '1'}
            onAutoOpened={clearParams}
            onStart={async (date, testIds, secondsPerQuestion) => {
              let newQuizId = null
              if (testIds.length) {
                try {
                  newQuizId = await quizActions.create(group.id, testIds, secondsPerQuestion)
                  toast.success("Savol-javob ochildi — o'quvchilarga bildirishnoma yuborildi")
                } catch (err) {
                  toast.error(err?.data ?? "Savol-javobni ochib bo'lmadi")
                  throw err
                }
              }
              setQuizId(newQuizId)
              setLessonDate(date)
              setSessionActive(true)
            }}
          />
          <DeleteGroupDialog group={group} redirectAfter />
        </div>
        </div>
      </div>

      {coinsPending && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-warn-soft px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-warn">
            <AlertTriangle className="size-4" aria-hidden="true" />
            {lastLesson.lessonNumber}-dars davomati saqlangan, lekin coin qo'yilmagan
          </span>
          <Button
            size="sm"
            onClick={openCoinStep}
          >
            Coin qo'yish
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="O'quvchilar" value={stats.studentCount} note={removedCount ? `${removedCount} nafari chiqarilgan` : 'Hammasi faol'} />
        <Kpi label="Davomat" value={att.attendanceRate != null ? Math.round(att.attendanceRate) : '—'} unit={att.attendanceRate != null ? '%' : undefined} bar={att.attendanceRate} barTone={attendanceTone(att.attendanceRate)} note={`${att.absentCount} qoldirilgan · ${att.lateCount} kechikkan`} />
        <Kpi label="O'rtacha coin" value={stats.avgCoins} note="bir o'quvchiga, butun davr" />
        <Kpi label="O'tilgan darslar" value={stats.lessonCount} note={stats.lastLessonDate ? `Oxirgisi: ${formatUzDate(stats.lastLessonDate)}` : "Hali dars o'tilmagan"} />
        <Kpi label="Keyingi dars" value={`${nextLessonNumber}`} unit="-dars" note={`${monthIndex}-oy dasturi`} />
      </div>

      <Tabs defaultValue={params.get('vazifa') === '1' ? 'homework' : 'students'}>
        <TabsList>
          <TabsTrigger value="students">O'quvchilar</TabsTrigger>
          <TabsTrigger value="lessons">Darslar</TabsTrigger>
          <TabsTrigger value="attendance">Davomat</TabsTrigger>
          <TabsTrigger value="homework">Uy vazifalari</TabsTrigger>
          <TabsTrigger value="tests">Testlar</TabsTrigger>
        </TabsList>
        <TabsContent value="students">
          <Card>
            <CardContent>
              <StudentRosterTable students={groupStudents} transactions={transactions} />
              <RemovedStudentsList
                students={students.filter((s) => s.groupId === group.id && s.status === STUDENT_STATUS.REMOVED)}
                transactions={transactions}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="lessons">
          <Card>
            <CardContent>
              <LessonsList lessons={groupLessons} coinEntries={coinEntries} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="attendance">
          <Card>
            <CardContent>
              <AttendanceHistory lessons={groupLessons} attendance={attendance} students={groupStudents} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="homework">
          <Card>
            <CardContent>
              <HomeworkPanel
                group={group}
                students={groupStudents}
                latestLessonNumber={groupLessons.length ? Math.max(...groupLessons.map((l) => l.lessonNumber)) : null}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="tests">
          <GroupTestsTab groupId={group.id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
