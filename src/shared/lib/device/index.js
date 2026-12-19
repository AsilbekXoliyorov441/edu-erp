/** Phone or tablet? Used to keep the in-class Q&A off mobile, where an AI assistant reads the
 * screen with one gesture. Several signals, so "desktop site" mode on a phone is caught too:
 * the browser's own mobile flag, the user agent, iPadOS posing as a Mac, and a touch-only
 * screen (no mouse or trackpad at all). A touchscreen laptop still has a fine pointer → desktop. */
export function isMobileDevice() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (navigator.userAgentData?.mobile) return true
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle|Opera Mini|IEMobile/i.test(ua)) return true
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true
  if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) return true
  return false
}
