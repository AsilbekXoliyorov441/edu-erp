import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { GROUP_DIRECTIONS, GROUP_SCHEDULES } from '@/entities/group/model/options'
import { GroupIcon } from '@/entities/group/ui/GroupIcon'

function OptionButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
    >
      {children}
    </button>
  )
}

/** Name, direction, weekly track and lesson time — shared by the create and edit dialogs. */
export function GroupFormFields({ form, onChange, idPrefix = 'group' }) {
  const set = (key) => (value) => onChange({ ...form, [key]: value })

  return (
    <div>
      <div>
        <Label htmlFor={`${idPrefix}-name`}>Guruh nomi</Label>
        <Input
          id={`${idPrefix}-name`}
          value={form.name}
          onChange={(e) => set('name')(e.target.value)}
          placeholder="Masalan: Frontend PDP-24F"
          autoFocus
          required
        />
      </div>

      <div>
        <Label>Yo'nalish</Label>
        <div>
          {GROUP_DIRECTIONS.map((d) => (
            <OptionButton
              key={d.key}
              active={form.direction === d.key}
              onClick={() => set('direction')(d.key)}
            >
              <GroupIcon direction={d.key} />
              <span>{d.label}</span>
            </OptionButton>
          ))}
        </div>
      </div>

      <div>
        <Label>Dars kunlari</Label>
        <div>
          {GROUP_SCHEDULES.map((s) => (
            <OptionButton key={s.key} active={form.schedule === s.key} onClick={() => set('schedule')(s.key)}>
              <p>{s.label}</p>
              <p>{s.days}</p>
            </OptionButton>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-start`}>Dars vaqti</Label>
        <div>
          <Input
            id={`${idPrefix}-start`}
            type="time"
            value={form.startTime}
            onChange={(e) => set('startTime')(e.target.value)}
            aria-label="Boshlanish vaqti"
            required
          />
          <span>—</span>
          <Input
            type="time"
            value={form.endTime}
            onChange={(e) => set('endTime')(e.target.value)}
            aria-label="Tugash vaqti"
            required
          />
        </div>
      </div>
    </div>
  )
}
