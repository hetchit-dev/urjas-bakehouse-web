import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'

import { Button, Checkbox, Input, Select, Textarea } from '@/components/ui'
import { slugify } from '@/features/categories/adminSchema'
import type { Category } from '@/features/categories/types'
import { env } from '@/lib/env'

import { productFormSchema } from '../../adminSchema'
import type { ProductFormInput, ProductFormValues } from '../../adminSchema'

import './product-form.css'

interface ProductFormProps {
  defaultValues: ProductFormInput
  categories: readonly Category[]
  onSubmit: (values: ProductFormValues) => Promise<void>
  submitting: boolean
  error: string | null
  submitLabel: string
  /** `true` while creating, so the web address follows the name as it is typed. */
  isNew: boolean
  cancelTo: string
}

/**
 * The standard-product editor.
 *
 * ## Why React Hook Form here and nowhere else
 *
 * The sign-up form has three fields and is fine with `useState`. This one has
 * seventeen, two of which are long prose, and re-rendering all of them on every
 * keystroke is the difference between a form that feels instant and one that
 * lags while somebody writes an ingredients list. React Hook Form keeps the
 * inputs uncontrolled and only re-renders what changed, and `zodResolver` means
 * the schema doing the validating is the same one describing the shape.
 *
 * ## Cakes are not here
 *
 * Weights, flavours and the piped-message fields are deliberately absent, and
 * `type` is written as `standard` on create. A cake needs `product_variants`
 * and `product_flavours` rows alongside it, which is a different editor with a
 * different shape, and pretending one form can do both is how you end up with a
 * brownie that has a weight.
 *
 * ## Validation is a courtesy, not a control
 *
 * Every limit here mirrors the live column it writes to, so a rejection happens
 * under the field that caused it rather than as a 400 after Save. Appwrite
 * validates again and its answer is the one that decides — in particular the
 * unique slug index, which no client-side check can guarantee because another
 * admin may be saving the same slug at the same moment.
 */
export function ProductForm({
  defaultValues,
  categories,
  onSubmit,
  submitting,
  error,
  submitLabel,
  isNew,
  cancelTo,
}: ProductFormProps) {
  /*
   * Once the web address has been touched it stops following the name, and it
   * never follows it at all when editing: a slug is a public URL customers may
   * have bookmarked and search engines have indexed, so rewriting it because
   * somebody fixed a typo in the name would break every link without saying so.
   */
  const [slugLocked, setSlugLocked] = useState(!isNew)

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
    mode: 'onBlur',
  })

  /*
   * `useWatch` rather than the `watch()` returned by `useForm`: watch cannot be
   * memoized safely, so it re-runs on every render and defeats the point of an
   * uncontrolled form. These two subscriptions are the only values the markup
   * genuinely reacts to — whether the stock fields are in play, and the address
   * shown in the hint.
   */
  const trackInventory = useWatch({ control, name: 'trackInventory' })
  const slugPreview = useWatch({ control, name: 'slug' })

  if (categories.length === 0) {
    return (
      <div className="product-form__blocked">
        <h2>There are no categories yet</h2>
        <p>
          Every product belongs to a category, so there is nothing to file this one under.
          Create a category first — it takes a moment, and you can come straight back.
        </p>
        <Link to="/admin/categories" className="product-form__blocked-link">
          Go to categories
        </Link>
      </div>
    )
  }

  return (
    <form
      className="product-form"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(async (values) => {
          await onSubmit(values)
        })(event)
      }}
    >
      <fieldset className="product-form__group" disabled={submitting}>
        <legend className="product-form__legend">Basics</legend>

        <Input
          label="Name"
          required
          {...register('name', {
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              if (!slugLocked) {
                setValue('slug', slugify(event.target.value))
              }
            },
          })}
          {...(errors.name?.message !== undefined ? { error: errors.name.message } : {})}
        />

        <Input
          label="Web address"
          required
          hint={`Customers see /product/${slugPreview || 'your-product'}.${
            isNew ? '' : ' Changing this breaks existing links.'
          }`}
          {...register('slug', {
            onChange: () => {
              setSlugLocked(true)
            },
          })}
          {...(errors.slug?.message !== undefined ? { error: errors.slug.message } : {})}
        />

        <Select
          label="Category"
          required
          placeholder="Choose a category"
          {...register('categoryId')}
          {...(errors.categoryId?.message !== undefined
            ? { error: errors.categoryId.message }
            : {})}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {category.isActive ? '' : ' — hidden from the shop'}
            </option>
          ))}
        </Select>

        <Textarea
          label="Short description"
          optional
          rows={2}
          maxLength={300}
          showCount
          hint="One line, shown on the product card in the shop."
          {...register('shortDescription')}
          {...(errors.shortDescription?.message !== undefined
            ? { error: errors.shortDescription.message }
            : {})}
        />

        <Textarea
          label="Description"
          optional
          rows={6}
          maxLength={5000}
          showCount
          hint="The full description on the product page."
          {...register('description')}
          {...(errors.description?.message !== undefined
            ? { error: errors.description.message }
            : {})}
        />
      </fieldset>

      <fieldset className="product-form__group" disabled={submitting}>
        <legend className="product-form__legend">Price and stock</legend>

        <div className="product-form__row">
          <Input
            label={`Price (${env.currency})`}
            required
            inputMode="decimal"
            placeholder="12.50"
            /* Dollars in, cents stored. The schema does the conversion, so the
               field never holds a value in a unit nobody types in. */
            {...register('price')}
            {...(errors.price?.message !== undefined ? { error: errors.price.message } : {})}
          />

          <Input
            label="SKU"
            optional
            hint="Your own code for this product, if you use one."
            {...register('sku')}
            {...(errors.sku?.message !== undefined ? { error: errors.sku.message } : {})}
          />
        </div>

        <Checkbox
          label="Track stock for this product"
          description="With this off, the product is always shown as available and the numbers below are ignored. Right for something baked to order."
          {...register('trackInventory')}
        />

        <div className="product-form__row">
          <Input
            label="Stock on hand"
            inputMode="numeric"
            disabled={!trackInventory}
            {...register('stock')}
            {...(errors.stock?.message !== undefined ? { error: errors.stock.message } : {})}
          />

          <Input
            label="Low-stock threshold"
            inputMode="numeric"
            disabled={!trackInventory}
            hint="At or below this, the shop shows “Only a few left”."
            {...register('lowStockThreshold')}
            {...(errors.lowStockThreshold?.message !== undefined
              ? { error: errors.lowStockThreshold.message }
              : {})}
          />
        </div>
      </fieldset>

      <fieldset className="product-form__group" disabled={submitting}>
        <legend className="product-form__legend">Details</legend>

        <Textarea
          label="Ingredients"
          optional
          rows={4}
          maxLength={2000}
          showCount
          {...register('ingredients')}
          {...(errors.ingredients?.message !== undefined
            ? { error: errors.ingredients.message }
            : {})}
        />

        <Textarea
          label="Allergens"
          optional
          rows={3}
          maxLength={1000}
          showCount
          hint="Say what it contains and what it may have been made alongside. People rely on this."
          {...register('allergens')}
          {...(errors.allergens?.message !== undefined
            ? { error: errors.allergens.message }
            : {})}
        />

        <Textarea
          label="Serving information"
          optional
          rows={3}
          maxLength={2000}
          showCount
          hint="Servings, slicing, how to present it."
          {...register('servingInfo')}
          {...(errors.servingInfo?.message !== undefined
            ? { error: errors.servingInfo.message }
            : {})}
        />
      </fieldset>

      <fieldset className="product-form__group" disabled={submitting}>
        <legend className="product-form__legend">Visibility</legend>

        <Checkbox
          label="Show this product in the shop"
          description="Turn it off to take it down without deleting anything. Past orders are unaffected."
          {...register('isActive')}
        />

        <Checkbox
          label="Feature this product"
          description="Featured products appear in the highlights on the homepage."
          {...register('isFeatured')}
        />
      </fieldset>

      <fieldset className="product-form__group" disabled={submitting}>
        <legend className="product-form__legend">Search engines</legend>
        <p className="product-form__note">
          Both are optional. Left empty, search engines use the product name and the short
          description, which is usually the right answer.
        </p>

        <Input
          label="SEO title"
          optional
          {...register('seoTitle')}
          {...(errors.seoTitle?.message !== undefined ? { error: errors.seoTitle.message } : {})}
        />

        <Textarea
          label="SEO description"
          optional
          rows={2}
          maxLength={300}
          showCount
          {...register('seoDescription')}
          {...(errors.seoDescription?.message !== undefined
            ? { error: errors.seoDescription.message }
            : {})}
        />
      </fieldset>

      {error ? (
        <p className="product-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="product-form__actions">
        <Link to={cancelTo} className="product-form__cancel">
          Cancel
        </Link>
        <Button type="submit" loading={submitting} loadingLabel="Saving">
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
