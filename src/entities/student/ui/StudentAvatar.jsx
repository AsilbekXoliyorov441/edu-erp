import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import { cn } from '@/shared/lib/utils'
import { getInitials } from '@/entities/student/lib/getInitials'

const SIZE_CLASSES = {
  sm: 'size-8 text-xs',
  default: 'size-9 text-xs',
  lg: 'size-16 text-lg',
}

/** A student's photo, or their initials on the one person tone. */
function StudentAvatar({ student, className, size = 'default' }) {
  const initials = getInitials(student.fullName) || '?'
  return (
    <Avatar className={cn(SIZE_CLASSES[size], className)}>
      {student.avatar && <AvatarImage src={student.avatar} alt={student.fullName} />}
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  )
}

export { StudentAvatar }
