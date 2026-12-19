import { useState } from 'react'
import { Camera, Loader2, Trash2 } from 'lucide-react'
import { useAvatarUpload } from '@/features/upload-avatar/model/useAvatarUpload'

/** Hidden file input + a trigger. `children(open, busy)` renders a custom trigger; without it a
 * small camera badge is shown (meant to sit on the corner of an avatar). */
export function AvatarUploadButton({ children, onUploaded }) {
  // The input element is kept in state (not a ref) so `open` can be handed to render props.
  const [input, setInput] = useState(null)
  const { upload, busy } = useAvatarUpload()
  const open = () => input?.click()

  return (
    <>
      <input
        ref={setInput}
        type="file"
        accept="image/*"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          const url = await upload(file)
          if (url) onUploaded?.(url)
        }}
      />
      {children ? (
        children(open, busy)
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={busy}
          aria-label="Rasm yuklash"
          title="Rasm yuklash"
        >
          {busy ? <Loader2 /> : <Camera />}
        </button>
      )}
    </>
  )
}

export function AvatarRemoveButton() {
  const { remove, busy } = useAvatarUpload()
  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
    >
      <Trash2 /> Rasmni o'chirish
    </button>
  )
}
