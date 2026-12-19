import { GiftIcon } from '@/entities/gift/ui/GiftIcon'

/** Square gift picture, or its icon on a coin-tinted tile when there is no image. */
export function GiftThumb({ image, icon, name }) {
  return (
    <div>
      {image ? (
        <img src={image} alt={name}  loading="lazy" />
      ) : (
        <div>
          <GiftIcon icon={icon} />
        </div>
      )}
    </div>
  )
}
