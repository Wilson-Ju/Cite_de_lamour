/** Resolve shared assets relative to the deployed app, including subdirectories. */
export function publicUrl(path) {
  if (!path || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\.?\/+/, '')}`
}
