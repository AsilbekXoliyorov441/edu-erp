import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import { getInitials } from '@/entities/student/lib/getInitials'


/** A student's photo, or their initials on the one person tone. */
function StudentAvatar({ student }) {
  const initials = getInitials(student.fullName) || '?'
  return (
    <Avatar>
      {student.avatar && <AvatarImage src={student.avatar} alt={student.fullName} />}
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  )
}

export { StudentAvatar }
