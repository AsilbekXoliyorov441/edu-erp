import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ChevronRight,
  CircleAlert,
  FileQuestion,
  FolderOpen,
  History,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Users2,
} from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { EmptyState } from '@/shared/ui/empty-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { TestFormDialog } from '@/features/manage-tests/ui/TestFormDialog'
import { DeleteTestDialog } from '@/features/manage-tests/ui/DeleteTestDialog'
import { useAuthStore } from '@/entities/session/model/store'
import { useTopics } from '@/entities/test/model/store'
import { useGroupStore } from '@/entities/group/model/store'
import {
  DEFAULT_SECTION,
  getTestSection,
  getTestSubject,
  groupTestsBySection,
  groupTestsBySubject,
} from '@/entities/test/lib/subject'
import { useMyAssignedTests } from '@/entities/test-assignment/model/store'
import { useMyAttempts } from '@/entities/quiz/model/store'
import { ROLES, ROUTES, TEST_SUBJECTS } from '@/shared/config/constants'

const UNASSIGNED = '__unassigned'

/* ───────────────────────── shared pieces ───────────────────────── */

function SubjectMark({ subject }) {
  return (
    <div
      aria-hidden="true"
    >
      {subject.short}
    </div>
  )
}

/** The selected subject lives in the URL (`?fan=html`), so the browser back button and
 * page refresh keep the teacher where they were. */
function useSubjectParam() {
  const [params, setParams] = useSearchParams()
  const subject = TEST_SUBJECTS.find((s) => s.key === params.get('fan')) ?? null
  const open = (key) => setParams(key ? { fan: key } : {})
  return [subject, open]
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div>
      <Search />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  )
}

function GroupSelect({ groups, value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger  aria-label="Guruh">
        <SelectValue placeholder="Guruh" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Barcha guruhlar</SelectItem>
        <SelectItem value={UNASSIGNED}>Guruhga ulanmaganlar</SelectItem>
        {groups.map((g) => (
          <SelectItem key={g.id} value={g.id}>
            {g.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Level 1 tile: one subject with its counts and a peek at its inner sections. */
function SubjectTile({ subject, tests, index, onOpen, warning }) {
  const sections = groupTestsBySection(tests)
  const named = sections.map((s) => s.name).filter((n) => n !== DEFAULT_SECTION)
  const questions = tests.reduce((sum, t) => sum + (t.questionCount ?? 0), 0)

  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04 }}
      whileHover={{ y: -3 }}
    >
      <span  style={{ backgroundColor: subject.color }} aria-hidden="true" />
      <div>
        <div>
          <SubjectMark subject={subject} size="lg" />
          <div>
            <p>{subject.label}</p>
            <p>
              {tests.length} mavzu · {questions} savol
            </p>
          </div>
          <ChevronRight />
        </div>
        <div>
          <span>
            <FolderOpen /> {sections.length} bo'lim
          </span>
          {named.slice(0, 3).map((name) => (
            <span key={name}>
              {name}
            </span>
          ))}
          {named.length > 3 && <span>+{named.length - 3}</span>}
        </div>
        {warning}
      </div>
    </motion.button>
  )
}

function SectionHeader({ title, count, color, action }) {
  return (
    <div>
      <h3>
        {color ? (
          <span  style={{ backgroundColor: color }} aria-hidden="true" />
        ) : (
          <FolderOpen  aria-hidden="true" />
        )}
        {title}
        <span>{count}</span>
      </h3>
      {action}
    </div>
  )
}

function Breadcrumb({ subject, onBack }) {
  return (
    <nav aria-label="Yo'l">
      <button
        type="button"
        onClick={onBack}
      >
        <ArrowLeft /> Testlar
      </button>
      <ChevronRight />
      <span>{subject.label}</span>
    </nav>
  )
}

function SectionChips({ sections, value, onChange }) {
  if (sections.length < 2) return null
  const total = sections.reduce((sum, s) => sum + s.tests.length, 0)
  return (
    <div role="tablist" aria-label="Bo'lim">
      {[{ name: 'all', label: "Barcha bo'limlar", count: total }, ...sections.map((s) => ({ name: s.name, label: s.name, count: s.tests.length }))].map(
        (s) => {
          const active = value === s.name
          return (
            <button
              key={s.name}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(s.name)}
            >
              {s.label}
              <span>{s.count}</span>
            </button>
          )
        },
      )}
    </div>
  )
}

/* ───────────────────────── teacher ───────────────────────── */

function TopicCard({ topic, index, showSubject }) {
  const subject = getTestSubject(topic)
  const groupNames = topic.groupNames ?? []
  const shown = groupNames.slice(0, 2)
  const hidden = groupNames.length - shown.length

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.03 }}>
      <Card>
        <CardContent>
          <Link to={ROUTES.testDetail(topic.id)}>
            <SubjectMark subject={subject} />
            <div>
              <p  title={topic.title}>
                {topic.title}
              </p>
              {showSubject && (
                <p>
                  {subject.label} › {getTestSection(topic)}
                </p>
              )}
              <div>
                <Badge variant="secondary">
                  <FileQuestion /> {topic.questionCount} savol
                </Badge>
                {topic.attemptCount > 0 && (
                  <Badge variant="secondary">
                    <History /> {topic.attemptCount} urinish
                  </Badge>
                )}
              </div>
              <div>
                {groupNames.length === 0 ? (
                  <span>
                    <CircleAlert /> Guruhga ulanmagan
                  </span>
                ) : (
                  <>
                    {shown.map((name) => (
                      <span
                        key={name}
                      >
                        <Users2 /> {name}
                      </span>
                    ))}
                    {hidden > 0 && <span>+{hidden}</span>}
                  </>
                )}
                {topic.questionCount === 0 && (
                  <span>
                    <CircleAlert /> Savol yo'q
                  </span>
                )}
              </div>
            </div>
          </Link>
          <div>
            <TestFormDialog
              test={topic}
              trigger={
                <Button variant="ghost" size="icon"  aria-label="Tahrirlash">
                  <Pencil />
                </Button>
              }
            />
            <DeleteTestDialog test={topic} />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function TopicGrid({ topics, showSubject }) {
  return (
    <div>
      {topics.map((topic, index) => (
        <TopicCard key={topic.id} topic={topic} index={index} showSubject={showSubject} />
      ))}
    </div>
  )
}

function TeacherTestsPage() {
  const { items: topics, importPresets } = useTopics()
  const groups = useGroupStore((s) => s.items)
  const [subject, openSubject] = useSubjectParam()
  const [importing, setImporting] = useState(false)
  const [query, setQuery] = useState('')
  const [groupFilter, setGroupFilter] = useState('all')
  const [sectionFilter, setSectionFilter] = useState('all')

  const handleImportPresets = async () => {
    setImporting(true)
    try {
      const { added } = await importPresets()
      if (added > 0) toast.success(`${added} ta tayyor mavzu qo'shildi`)
      else toast.info("Tayyor mavzular allaqachon qo'shilgan")
    } catch (error) {
      toast.error(error?.data ?? 'Xatolik yuz berdi')
    } finally {
      setImporting(false)
    }
  }

  const goTo = (key) => {
    openSubject(key)
    setQuery('')
    setSectionFilter('all')
  }

  const needle = query.trim().toLocaleLowerCase()
  const byGroup = useMemo(
    () =>
      topics.filter((t) => {
        if (groupFilter === UNASSIGNED) return (t.groupIds ?? []).length === 0
        if (groupFilter !== 'all') return (t.groupIds ?? []).includes(groupFilter)
        return true
      }),
    [topics, groupFilter],
  )
  const matches = (t) =>
    !needle || t.title.toLocaleLowerCase().includes(needle) || getTestSection(t).toLocaleLowerCase().includes(needle)

  const unassignedCount = topics.filter((t) => (t.groupIds ?? []).length === 0).length
  const totalQuestions = topics.reduce((sum, t) => sum + t.questionCount, 0)

  const header = (
    <div>
      <div>
        <p>
          {topics.length} mavzu · {totalQuestions} savol
          {unassignedCount > 0 && (
            <>
              {' · '}
              <button
                type="button"
                onClick={() => setGroupFilter(UNASSIGNED)}
              >
                {unassignedCount} tasi guruhga ulanmagan
              </button>
            </>
          )}
        </p>
      </div>
      <div>
        <Button variant="outline"  onClick={handleImportPresets} disabled={importing}>
          <Sparkles /> Tayyor testlar
        </Button>
        <TestFormDialog
          defaultSubject={subject?.key}
          trigger={
            <Button>
              <Plus /> Mavzu qo'shish
            </Button>
          }
        />
      </div>
    </div>
  )

  if (topics.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon={ListChecks}
          title="Hali mavzu yo'q"
          description="Birinchi mavzuingizni yarating yoki “Tayyor testlar” orqali HTML, CSS, JavaScript va Python testlarini qo'shing."
        />
      </div>
    )
  }

  /* ── Level 2: one subject → its inner sections → topics ── */
  if (subject) {
    const subjectTopics = byGroup.filter((t) => getTestSubject(t).key === subject.key)
    const allSections = groupTestsBySection(subjectTopics.filter(matches))
    const sections = sectionFilter === 'all' ? allSections : allSections.filter((s) => s.name === sectionFilter)

    return (
      <div>
        {header}
        <Breadcrumb subject={subject} onBack={() => goTo(null)} />

        <div>
          <SubjectMark subject={subject} size="lg" />
          <div>
            <p>{subject.label}</p>
            <p>
              {subjectTopics.length} mavzu · {groupTestsBySection(subjectTopics).length} bo'lim ·{' '}
              {subjectTopics.reduce((sum, t) => sum + t.questionCount, 0)} savol
            </p>
          </div>
          <TestFormDialog
            defaultSubject={subject.key}
            trigger={
              <Button variant="outline">
                <Plus /> {subject.label} mavzusi
              </Button>
            }
          />
        </div>

        <div>
          <div>
            <SearchBox value={query} onChange={setQuery} placeholder={`${subject.label} ichida qidirish`} />
            <GroupSelect groups={groups} value={groupFilter} onChange={setGroupFilter} />
          </div>
          <SectionChips sections={allSections} value={sectionFilter} onChange={setSectionFilter} />
        </div>

        {sections.length === 0 ? (
          <p>Bu filtr bo'yicha mavzu topilmadi.</p>
        ) : (
          <div>
            {sections.map((section) => (
              <section key={section.name} aria-label={section.name}>
                <SectionHeader
                  title={section.name}
                  count={section.tests.length}
                  action={
                    <TestFormDialog
                      defaultSubject={subject.key}
                      defaultSection={section.name === DEFAULT_SECTION ? '' : section.name}
                      trigger={
                        <Button variant="ghost" size="sm">
                          <Plus /> Shu bo'limga
                        </Button>
                      }
                    />
                  }
                />
                <TopicGrid topics={section.tests} />
              </section>
            ))}
          </div>
        )}
      </div>
    )
  }

  /* ── Level 1: subjects (or search results across all of them) ── */
  const subjects = groupTestsBySubject(byGroup)
  const searchResults = needle ? groupTestsBySubject(byGroup.filter(matches)) : null

  return (
    <div>
      {header}

      <div>
        <SearchBox value={query} onChange={setQuery} placeholder="Barcha testlardan qidirish" />
        <GroupSelect groups={groups} value={groupFilter} onChange={setGroupFilter} />
      </div>

      {searchResults ? (
        searchResults.length === 0 ? (
          <p>“{query.trim()}” bo'yicha mavzu topilmadi.</p>
        ) : (
          <div>
            {searchResults.map(({ subject: s, tests }) => (
              <section key={s.key} aria-label={s.label}>
                <SectionHeader
                  title={s.label}
                  count={tests.length}
                  color={s.color}
                  action={
                    <Button variant="ghost" size="sm"  onClick={() => goTo(s.key)}>
                      Bo'limga o'tish <ChevronRight />
                    </Button>
                  }
                />
                <TopicGrid topics={tests} showSubject />
              </section>
            ))}
          </div>
        )
      ) : subjects.length === 0 ? (
        <p>Bu guruh uchun mavzu topilmadi.</p>
      ) : (
        <div>
          {subjects.map(({ subject: s, tests }, index) => {
            const unassigned = tests.filter((t) => (t.groupIds ?? []).length === 0).length
            return (
              <SubjectTile
                key={s.key}
                subject={s}
                tests={tests}
                index={index}
                onOpen={() => goTo(s.key)}
                warning={
                  unassigned > 0 && (
                    <span>
                      <CircleAlert /> {unassigned} tasi guruhga ulanmagan
                    </span>
                  )
                }
              />
            )
          })}
          <TestFormDialog
            trigger={
              <button
                type="button"
              >
                <Plus /> Yangi mavzu
              </button>
            }
          />
        </div>
      )}
    </div>
  )
}

/* ───────────────────────── student ───────────────────────── */

function StudentTestCard({ test, index, bestPercent }) {
  const subject = getTestSubject(test)
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.03 }}>
      <Link to={ROUTES.takeTest(test.id)}>
        <Card>
          <CardContent>
            <SubjectMark subject={subject} />
            <div>
              <p>{test.title}</p>
              <p>
                {test.questionCount} ta savol{bestPercent === null ? ' · hali yechilmagan' : ''}
              </p>
            </div>
            {bestPercent !== null ? (
              <Badge variant={bestPercent >= 80 ? 'success' : bestPercent >= 50 ? 'warning' : 'destructive'}>{bestPercent}%</Badge>
            ) : (
              <ChevronRight />
            )}
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  )
}

function StudentTestsPage() {
  const tests = useMyAssignedTests()
  const attempts = useMyAttempts()
  const [subject, openSubject] = useSubjectParam()

  const bestPercentFor = (testId) => {
    const testAttempts = attempts.filter((a) => a.testId === testId)
    if (testAttempts.length === 0) return null
    return Math.max(...testAttempts.map((a) => (a.totalQuestions ? Math.round((a.score / a.totalQuestions) * 100) : 0)))
  }
  const solvedIn = (list) => list.filter((t) => bestPercentFor(t.id) !== null).length

  const header = (
    <div>
      <h2>Testlar</h2>
      <p>
        {tests.length > 0 ? `${tests.length} ta test · ${solvedIn(tests)} tasi yechilgan` : "O'tilgan mavzular bo'yicha testlarni yeching"}
      </p>
    </div>
  )

  if (tests.length === 0) {
    return (
      <div>
        {header}
        <EmptyState icon={ListChecks} title="Hali test yo'q" description="Ustozingiz test qo'shganda shu yerda ko'rinadi." />
      </div>
    )
  }

  if (subject) {
    const subjectTests = tests.filter((t) => getTestSubject(t).key === subject.key)
    return (
      <div>
        {header}
        <Breadcrumb subject={subject} onBack={() => openSubject(null)} />
        {subjectTests.length === 0 ? (
          <p>Bu bo'limda test yo'q.</p>
        ) : (
          <div>
            {groupTestsBySection(subjectTests).map((section) => (
              <section key={section.name} aria-label={section.name}>
                <SectionHeader title={section.name} count={section.tests.length} />
                <div>
                  {section.tests.map((test, index) => (
                    <StudentTestCard key={test.id} test={test} index={index} bestPercent={bestPercentFor(test.id)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      {header}
      <div>
        {groupTestsBySubject(tests).map(({ subject: s, tests: subjectTests }, index) => {
          const solved = solvedIn(subjectTests)
          return (
            <SubjectTile
              key={s.key}
              subject={s}
              tests={subjectTests}
              index={index}
              onOpen={() => openSubject(s.key)}
              warning={
                <div>
                  <div>
                    <div
                      style={{ width: `${(solved / subjectTests.length) * 100}%`, backgroundColor: s.color }}
                    />
                  </div>
                  <p>
                    {solved}/{subjectTests.length} yechilgan
                  </p>
                </div>
              }
            />
          )
        })}
      </div>
    </div>
  )
}

export function TestsPage() {
  const role = useAuthStore((s) => s.role)
  return role === ROLES.TEACHER ? <TeacherTestsPage /> : <StudentTestsPage />
}
