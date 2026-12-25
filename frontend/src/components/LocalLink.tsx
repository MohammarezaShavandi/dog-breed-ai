import type { ComponentProps } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useLang } from '../i18n/LanguageProvider'

/** react-router links that keep the visitor in the current language (/fa prefix for Persian). */
export function LocalLink({ to, ...rest }: Omit<ComponentProps<typeof Link>, 'to'> & { to: string }) {
  const { localePath } = useLang()
  return <Link to={localePath(to)} {...rest} />
}

export function LocalNavLink({ to, ...rest }: Omit<ComponentProps<typeof NavLink>, 'to'> & { to: string }) {
  const { localePath } = useLang()
  return <NavLink to={localePath(to)} {...rest} />
}
