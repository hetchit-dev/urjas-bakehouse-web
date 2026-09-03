import { EmptyState } from '@/components/feedback/EmptyState'

import { AdminPageHeader } from './AdminPageHeader'

import './admin-placeholder.css'

interface AdminPlaceholderPageProps {
  title: string
  description: string
  /** What this screen will let somebody do, once it is built. */
  planned: readonly string[]
}

/**
 * A section of the admin panel that exists in the navigation but has no
 * functionality yet.
 *
 * The panel's shell is complete and its sections are real routes; what none of
 * them can do yet is read or write records. Rather than six pages that each
 * invent a way of saying so, this says it once, and lists what the screen is
 * going to do so the shape of the work is visible from inside the product.
 *
 * These are meant to be deleted. A section still rendering this is a section
 * that is not done.
 */
export function AdminPlaceholderPage({ title, description, planned }: AdminPlaceholderPageProps) {
  return (
    <>
      <AdminPageHeader title={title} description={description} />

      <EmptyState
        bordered
        title="Not built yet"
        description="The navigation and layout for this section are in place. The screen itself comes with its data phase."
      />

      <section className="admin-placeholder__planned" aria-labelledby="planned-heading">
        <h2 id="planned-heading" className="admin-placeholder__heading">
          What this screen will do
        </h2>
        <ul className="admin-placeholder__list">
          {planned.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
