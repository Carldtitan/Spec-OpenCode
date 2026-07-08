let nav: ((href: REDACTED => void) | undefined

export const setNavigate = (fn: (href: REDACTED => void) => {
  nav = fn
}

export const handleNotificationClick = (href?: REDACTED => {
  window.focus()
  if (!href) return
  if (nav) return nav(href)
  console.warn("notification-click: navigate function not set, falling back to window.location.assign")
  window.location.assign(href)
}
