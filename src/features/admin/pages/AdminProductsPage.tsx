import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { Button, DataTable, Input, Select, StatusBadge } from '@/components/ui'
import type { DataTableColumn, StatusIntent } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { useAdminCategories } from '@/features/categories/api/adminQueries'
import { useAdminProducts, useSetProductFlag } from '@/features/products/api/adminQueries'
import { toProductErrorMessage } from '@/features/products/api/adminProductRepository'
import type { Product } from '@/features/products/types'
import { formatMoney } from '@/lib/format/money'

import { AdminPageHeader } from '../components/AdminPageHeader'

import './admin-products.css'

/**
 * `/admin/products` — every product, searchable.
 *
 * ## Why the search is client-side
 *
 * `products` carries a fulltext index on `name`, so `Query.search` is available
 * — but it covers the name alone, and the thing somebody most often pastes into
 * a product search is a SKU. Filtering the already-loaded list matches name,
 * slug and SKU together, answers on every keystroke with no round trip, and
 * needs no debounce.
 *
 * That is the right trade for a bakehouse catalogue, and the wrong one for ten
 * thousand rows. When the list stops fitting in one fetch, this moves to the
 * server and gains pagination with it; the index is already there for that day.
 *
 * ## Filters live in the URL
 *
 * A filtered list is something people send to each other and come back to.
 * Keeping the state in `useSearchParams` means the back button works and the
 * link survives a refresh — and it costs nothing over `useState`.
 */

type StatusFilter = 'all' | 'active' | 'hidden' | 'featured'

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'All products',
  active: 'In the shop',
  hidden: 'Hidden',
  featured: 'Featured',
}

function matchesStatus(product: Product, filter: StatusFilter): boolean {
  if (filter === 'active') return product.isActive
  if (filter === 'hidden') return !product.isActive
  if (filter === 'featured') return product.isFeatured
  return true
}

function matchesSearch(product: Product, term: string): boolean {
  if (term.length === 0) return true
  const haystack = `${product.name} ${product.slug} ${product.sku ?? ''}`.toLowerCase()
  return haystack.includes(term)
}

/** Stock, described rather than just counted. */
function stockCell(product: Product): { label: string; intent: StatusIntent } {
  if (!product.trackInventory) return { label: 'Not tracked', intent: 'neutral' }
  if (product.stock === 0) return { label: 'Sold out', intent: 'critical' }
  if (product.stock <= product.lowStockThreshold) {
    return { label: `${String(product.stock)} left`, intent: 'warning' }
  }
  return { label: String(product.stock), intent: 'success' }
}

export function AdminProductsPage() {
  const products = useAdminProducts()
  const categories = useAdminCategories()
  const setFlag = useSetProductFlag()

  const [searchParams, setSearchParams] = useSearchParams()
  const [actionError, setActionError] = useState<string | null>(null)

  const search = searchParams.get('q') ?? ''
  const status = (searchParams.get('status') ?? 'all') as StatusFilter
  const categoryId = searchParams.get('category') ?? ''

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value.length === 0 || value === 'all') next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  const all = useMemo(() => products.data ?? [], [products.data])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()

    return all.filter(
      (product) =>
        matchesSearch(product, term) &&
        matchesStatus(product, status) &&
        (categoryId.length === 0 || product.categoryId === categoryId),
    )
  }, [all, search, status, categoryId])

  const filtered = search.trim().length > 0 || status !== 'all' || categoryId.length > 0

  async function toggle(product: Product, flag: 'isActive' | 'isFeatured') {
    setActionError(null)
    try {
      await setFlag.mutateAsync({
        id: product.id,
        flag,
        value: !(flag === 'isActive' ? product.isActive : product.isFeatured),
      })
    } catch (error) {
      setActionError(toProductErrorMessage(error))
    }
  }

  const columns: readonly DataTableColumn<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      render: (product) => (
        <div className="admin-products__identity">
          <Link to={`/admin/products/${product.id}`} className="admin-products__name">
            {product.name}
          </Link>
          <span className="admin-products__meta">
            {product.categoryName || 'Uncategorised'}
            {product.sku ? ` · ${product.sku}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'end',
      render: (product) => formatMoney(product.priceCents, product.currency),
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'end',
      priority: 'secondary',
      render: (product) => {
        const { label, intent } = stockCell(product)
        return (
          <StatusBadge intent={intent} size="sm">
            {label}
          </StatusBadge>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (product) => (
        <div className="admin-products__badges">
          <StatusBadge intent={product.isActive ? 'success' : 'neutral'} size="sm">
            {product.isActive ? 'In the shop' : 'Hidden'}
          </StatusBadge>
          {product.isFeatured ? (
            <StatusBadge intent="info" size="sm">
              Featured
            </StatusBadge>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'end',
      render: (product) => (
        <div className="admin-products__actions">
          <Link
            to={`/admin/products/${product.id}`}
            className={buttonClassName({ variant: 'ghost', size: 'sm' })}
          >
            Edit
          </Link>
          <Button
            variant="ghost"
            size="sm"
            disabled={setFlag.isPending}
            onClick={() => {
              void toggle(product, 'isActive')
            }}
          >
            {product.isActive ? 'Hide' : 'Show'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={setFlag.isPending}
            onClick={() => {
              void toggle(product, 'isFeatured')
            }}
          >
            {product.isFeatured ? 'Unfeature' : 'Feature'}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Products"
        description="Everything the shop sells. Cakes with weights and flavours get their own editor later."
        actions={
          <Link to="/admin/products/new" className={buttonClassName({ variant: 'primary' })}>
            New product
          </Link>
        }
      />

      <div className="admin-products__filters">
        <Input
          label="Search"
          type="search"
          hideLabel
          placeholder="Search by name, address or SKU"
          value={search}
          className="admin-products__search"
          onChange={(event) => {
            setParam('q', event.target.value)
          }}
        />

        <Select
          label="Status"
          hideLabel
          value={status}
          onChange={(event) => {
            setParam('status', event.target.value)
          }}
        >
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>

        <Select
          label="Category"
          hideLabel
          value={categoryId}
          onChange={(event) => {
            setParam('category', event.target.value)
          }}
        >
          <option value="">All categories</option>
          {(categories.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>

      {actionError ? (
        <p className="admin-products__error" role="alert">
          {actionError}
        </p>
      ) : null}

      {/*
        The count is a live region: filtering changes the table silently for
        somebody using a screen reader, and "3 of 24 products" is the only cue
        that anything happened.
      */}
      <p className="admin-products__count" role="status">
        {products.isPending
          ? 'Loading products…'
          : filtered
            ? `${String(visible.length)} of ${String(all.length)} products`
            : `${String(all.length)} ${all.length === 1 ? 'product' : 'products'}`}
      </p>

      <DataTable
        caption="Products"
        columns={columns}
        rows={visible}
        getRowId={(product) => product.id}
        isPending={products.isPending}
        isError={products.isError}
        error={products.error}
        onRetry={() => {
          void products.refetch()
        }}
        emptyTitle={filtered ? 'Nothing matches those filters' : 'No products yet'}
        emptyDescription={
          filtered
            ? 'Try a different search, or clear the filters to see everything.'
            : 'Add the first product and it will appear in the shop straight away.'
        }
        emptyAction={
          filtered ? (
            <Button
              variant="ghost"
              onClick={() => {
                setSearchParams(new URLSearchParams(), { replace: true })
              }}
            >
              Clear filters
            </Button>
          ) : (
            <Link to="/admin/products/new" className={buttonClassName({ variant: 'primary' })}>
              New product
            </Link>
          )
        }
      />
    </>
  )
}
