import { NavLink } from 'react-router-dom'

import { ADMIN_NAV } from '../adminNavigation'

import './admin-nav.css'

interface AdminNavProps {
  /**
   * `sidebar` is the dense desktop rail. `drawer` is the roomier mobile sheet,
   * which adds a line of description under each label — there is space for it
   * there, and a full-screen menu is where somebody is most likely to be
   * looking for something rather than going straight to it.
   */
  variant: 'sidebar' | 'drawer'
}

/**
 * The admin navigation list.
 *
 * One component for both the sidebar and the mobile drawer. They differ in
 * density, not in content, and the moment they are separate components is the
 * moment a new section appears in one and not the other.
 */
export function AdminNav({ variant }: AdminNavProps) {
  return (
    <div className={`admin-nav admin-nav--${variant}`}>
      {ADMIN_NAV.map((group) => (
        <div key={group.heading} className="admin-nav__group">
          {/*
            A real heading rather than a styled paragraph: it gives screen
            reader users the same "skip to the group I want" shortcut that the
            visual grouping gives everyone else.
          */}
          <h2 className="admin-nav__heading">{group.heading}</h2>

          <ul className="admin-nav__list" role="list">
            {group.items.map((item) => {
              const Icon = item.icon

              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end ?? false}
                    className={({ isActive }) =>
                      isActive ? 'admin-nav__link admin-nav__link--active' : 'admin-nav__link'
                    }
                  >
                    <Icon className="admin-nav__icon" />
                    <span className="admin-nav__text">
                      <span className="admin-nav__label">{item.label}</span>
                      {variant === 'drawer' ? (
                        <span className="admin-nav__description">{item.description}</span>
                      ) : null}
                    </span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
