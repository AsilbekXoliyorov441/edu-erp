import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Circle, Code2, ImagePlus, Loader2, Lock, X } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { Switch } from '@/shared/ui/switch'
import { CodeBlock } from '@/shared/ui/code-block'
import { useQuestionsForTest, useUploadQuestionImage } from '@/entities/test-question/model/store'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Mounted only while the dialog is open, so its field state always starts fresh from `question`. */
function QuestionFormBody({ testId, question, onDone }) {
  const isEdit = Boolean(question)
  const [text, setText] = useState(question?.text ?? '')
  const [isCode, setIsCode] = useState(question?.isCode ?? false)
  const [examOnly, setExamOnly] = useState(question?.examOnly ?? false)
  const [options, setOptions] = useState(question?.options ?? ['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(question?.correctIndex ?? 0)
  const [imageStorageId, setImageStorageId] = useState(question?.imageStorageId ?? undefined)
  const [imagePreview, setImagePreview] = useState(question?.imageUrl ?? null)
  const [imageFile, setImageFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)
  const { create, update } = useQuestionsForTest(testId)
  const uploadImage = useUploadQuestionImage(testId)

  const setOption = (index, value) => {
    setOptions((prev) => prev.map((o, i) => (i === index ? value : o)))
  }

  const handlePickImage = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error("Faqat rasm fayli yuklash mumkin")
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Rasm hajmi 5 MB dan oshmasligi kerak")
      return
    }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleRemoveImage = () => {
    setImageFile(null)
    setImagePreview(null)
    setImageStorageId(undefined)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedText = text.trim()
    const trimmedOptions = options.map((o) => o.trim())
    if (!trimmedText || trimmedOptions.some((o) => !o)) {
      toast.error("Savol matni va barcha 4 ta javobni to'ldiring")
      return
    }

    let finalImageStorageId = imageStorageId
    if (imageFile) {
      setUploading(true)
      try {
        finalImageStorageId = await uploadImage(imageFile)
      } catch {
        toast.error("Rasmni yuklab bo'lmadi, qaytadan urinib ko'ring")
        setUploading(false)
        return
      }
      setUploading(false)
    }

    const payload = { text: trimmedText, isCode, imageStorageId: finalImageStorageId, options: trimmedOptions, correctIndex, examOnly }
    if (isEdit) {
      await update(question.id, payload)
      toast.success('Savol yangilandi')
    } else {
      await create(payload)
      toast.success("Savol qo'shildi")
    }
    onDone()
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Savolni tahrirlash' : "Yangi savol qo'shish"}</DialogTitle>
        <DialogDescription>4 ta javob varianti kiriting va to'g'ri javobni belgilang.</DialogDescription>
      </DialogHeader>

      <div>
        <div>
          <Label htmlFor="question-text">Savol matni</Label>
          <Label htmlFor="question-code-toggle">
            <Code2 /> Kod formatida
            <Switch id="question-code-toggle" checked={isCode} onCheckedChange={setIsCode} />
          </Label>
        </div>
        <Textarea
          id="question-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={isCode ? 'Masalan: console.log(typeof [])' : 'Savol matnini kiriting'}
          autoFocus
          required
        />
        {isCode && text.trim() && <CodeBlock code={text} />}

        <div>
          <Label>Rasm (ixtiyoriy)</Label>
          {imagePreview ? (
            <div>
              <img src={imagePreview} alt="Savol rasmi" />
              <button
                type="button"
                onClick={handleRemoveImage}
                aria-label="Rasmni o'chirish"
              >
                <X />
              </button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm"  onClick={() => fileInputRef.current?.click()}>
              <ImagePlus /> Rasm biriktirish
            </Button>
          )}
          <input ref={fileInputRef} type="file" accept="image/*"  onChange={handlePickImage} />
        </div>

        <div>
          <Label>Javob variantlari — to'g'risini belgilang</Label>
          {options.map((option, index) => (
            <div key={index}>
              <button
                type="button"
                onClick={() => setCorrectIndex(index)}
                aria-label={`${OPTION_LETTERS[index]} variantini to'g'ri deb belgilash`}
              >
                {correctIndex === index ? <CheckCircle2 /> : <Circle />}
                {OPTION_LETTERS[index]}
              </button>
              <Input
                value={option}
                onChange={(e) => setOption(index, e.target.value)}
                placeholder={`${OPTION_LETTERS[index]} varianti`}
                required
              />
            </div>
          ))}
        </div>

        <Label
          htmlFor="question-exam-toggle"
        >
          <span>
            <span>
              <Lock /> Faqat darsda
            </span>
            <span>
              Mahallada va o'quvchining mustaqil testida chiqmaydi — darsdagi savol-javobda birinchi navbatda so'raladi.
            </span>
          </span>
          <Switch id="question-exam-toggle" checked={examOnly} onCheckedChange={setExamOnly} />
        </Label>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={uploading}>
          {uploading && <Loader2 />}
          {isEdit ? 'Saqlash' : "Qo'shish"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function QuestionFormDialog({ testId, question, trigger }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        {open && <QuestionFormBody testId={testId} question={question} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}
