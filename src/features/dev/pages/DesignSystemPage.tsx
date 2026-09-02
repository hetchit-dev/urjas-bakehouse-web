import { useState } from 'react'

import { Container } from '@/components/layout/Container'
import { AppImage, ContentImage, PlaceholderImage, ProductImage } from '@/components/media'
import { Section } from '@/components/layout/Section'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  Checkbox,
  Divider,
  IconButton,
  Input,
  Radio,
  RadioGroup,
  Select,
  Skeleton,
  SkeletonGroup,
  Textarea,
} from '@/components/ui'
import type { ButtonVariant } from '@/components/ui'

import './design-system.css'

const BUTTON_VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger']

const COLOR_TOKENS = [
  { name: 'Main Bakehouse Pink', token: '--color-pink', hex: '#E9788B' },
  { name: 'Light Pink', token: '--color-pink-light', hex: '#F4A9B2' },
  { name: 'Wall Pink', token: '--color-pink-wall', hex: '#F8D5D5' },
  { name: 'Background Cream', token: '--color-cream', hex: '#FFF3E7' },
  { name: 'Counter / Wood', token: '--color-wood', hex: '#C98F68' },
  { name: 'Warm Peach', token: '--color-peach', hex: '#F2AA78' },
  { name: 'Hair / Dark Brown', token: '--color-brown', hex: '#493027' },
  { name: 'Chocolate', token: '--color-chocolate', hex: '#70402D' },
  { name: 'Accent Blue', token: '--color-blue', hex: '#4776A7' },
  { name: 'Gold Accent', token: '--color-gold', hex: '#E7A72C' },
  { name: 'Plant Green', token: '--color-green', hex: '#78986B' },
  { name: 'Outline', token: '--color-outline', hex: '#392D2A' },
  { name: 'Warm White', token: '--color-white-warm', hex: '#FFFDF8' },
]

const TYPE_SCALE = ['4xl', '3xl', '2xl', 'xl', 'lg', 'base', 'sm', 'xs'] as const
const SPACE_SCALE = ['1', '2', '3', '4', '5', '6', '7', '8'] as const
const RADIUS_SCALE = ['xs', 'sm', 'md', 'lg', 'card', 'xl', 'pill'] as const
const SHADOW_SCALE = ['xs', 'sm', 'md', 'lg', 'xl'] as const

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path
        d="M12 20s-7-4.5-7-9.5a4 4 0 0 1 7-2.6 4 4 0 0 1 7 2.6C19 15.5 12 20 12 20Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path
        d="M4 5h2l2 10h9l2-7H7m2 14a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Development-only gallery of the design system.
 *
 * Registered by the router only when `import.meta.env.DEV` is true, so it never
 * reaches a production bundle. This is a review surface, not a product page.
 */
export function DesignSystemPage() {
  const [message, setMessage] = useState('Happy Birthday!')
  const [loading, setLoading] = useState(false)

  return (
    <>
      <Section spacing="lg" tone="surface">
        <SectionHeading
          eyebrow="Development only"
          title="Design system"
          size="lg"
          description="Every token and foundational component in one place. Not shipped to production."
        />
      </Section>

      {/* ---------------- Colour ---------------- */}
      <Section title="Colour" description="The locked palette. Every other colour is derived from these thirteen.">
        <ul className="swatch-grid" role="list">
          {COLOR_TOKENS.map((color) => (
            <li key={color.token}>
              <Card padding="none" elevation="sm">
                <div className="swatch" style={{ backgroundColor: `var(${color.token})` }} />
                <div className="swatch__meta">
                  <p className="swatch__name">{color.name}</p>
                  <p className="swatch__code">{color.hex}</p>
                  <p className="swatch__token">{color.token}</p>
                </div>
              </Card>
            </li>
          ))}
        </ul>

        <Divider spacing="lg" />

        <SectionHeading as="h3" size="sm" title="Semantic and derived" />
        <div className="chip-row">
          {[
            ['Accent', '--color-accent'],
            ['Accent hover', '--color-accent-hover'],
            ['Danger (derived)', '--color-danger'],
            ['Success', '--color-success'],
            ['Warning', '--color-warning'],
            ['Info', '--color-info'],
            ['Text', '--color-text'],
            ['Text strong', '--color-text-strong'],
            ['Text muted', '--color-text-muted'],
          ].map(([label, token]) => (
            <div key={token} className="chip">
              <span className="chip__dot" style={{ backgroundColor: `var(${token})` }} />
              {label}
            </div>
          ))}
        </div>
      </Section>

      {/* ---------------- Typography ---------------- */}
      <Section title="Typography" tone="surface">
        <div className="stack">
          {TYPE_SCALE.map((step) => (
            <p key={step} style={{ fontSize: `var(--text-${step})`, lineHeight: 'var(--leading-tight)' }}>
              <span className="type-label">--text-{step}</span> Freshly baked with a little magic
            </p>
          ))}
        </div>

        <Divider spacing="lg" />

        <div className="stack">
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)' }}>
            Display face — headings and the logotype
          </p>
          <p style={{ fontFamily: 'var(--font-sans)' }}>
            Body face — paragraphs, labels and interface copy.
          </p>
          <p style={{ fontFamily: 'var(--font-mono)' }}>Mono — order numbers, SKUs, code.</p>
        </div>
      </Section>

      {/* ---------------- Spacing, radii, shadows ---------------- */}
      <Section title="Spacing, radii and shadows">
        <SectionHeading as="h3" size="sm" title="Spacing" />
        <div className="stack">
          {SPACE_SCALE.map((step) => (
            <div key={step} className="ruler">
              <span className="type-label">--space-{step}</span>
              <span className="ruler__bar" style={{ width: `var(--space-${step})` }} />
            </div>
          ))}
        </div>

        <Divider spacing="lg" />

        <SectionHeading as="h3" size="sm" title="Radii" />
        <div className="chip-row">
          {RADIUS_SCALE.map((step) => (
            <div key={step} className="radius-demo" style={{ borderRadius: `var(--radius-${step})` }}>
              {step}
            </div>
          ))}
        </div>

        <Divider spacing="lg" />

        <SectionHeading as="h3" size="sm" title="Shadows" />
        <div className="chip-row">
          {SHADOW_SCALE.map((step) => (
            <div key={step} className="shadow-demo" style={{ boxShadow: `var(--shadow-${step})` }}>
              {step}
            </div>
          ))}
        </div>
      </Section>

      {/* ---------------- Buttons ---------------- */}
      <Section title="Button" tone="surface" description="Five variants, three sizes, plus loading and disabled states.">
        <div className="chip-row">
          {BUTTON_VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>

        <Divider spacing="md" />

        <div className="chip-row">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>

        <Divider spacing="md" />

        <div className="chip-row">
          <Button iconStart={<HeartIcon />}>With icon</Button>
          <Button variant="outline" iconEnd={<CartIcon />}>
            Add to cart
          </Button>
          <Button disabled>Disabled</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true)
              setTimeout(() => setLoading(false), 1500)
            }}
          >
            Click to load
          </Button>
        </div>

        <Divider spacing="md" />

        <SectionHeading as="h3" size="sm" title="IconButton" />
        <div className="chip-row">
          {BUTTON_VARIANTS.map((variant) => (
            <IconButton key={variant} variant={variant} label={`${variant} action`}>
              <HeartIcon />
            </IconButton>
          ))}
          <IconButton shape="square" variant="outline" label="Square outline action">
            <CartIcon />
          </IconButton>
        </div>
      </Section>

      {/* ---------------- Badges ---------------- */}
      <Section title="Badge">
        <div className="chip-row">
          <Badge tone="gold" icon={<HeartIcon />}>
            Best Seller
          </Badge>
          <Badge tone="green">Eggless</Badge>
          <Badge tone="pink">Handmade</Badge>
          <Badge tone="blue">Pickup Only</Badge>
          <Badge tone="chocolate">No Preservatives</Badge>
          <Badge tone="danger">Sold out</Badge>
          <Badge tone="neutral">Neutral</Badge>
        </div>

        <Divider spacing="md" />

        <div className="chip-row">
          {(['pink', 'gold', 'green', 'blue', 'chocolate', 'danger', 'neutral'] as const).map((tone) => (
            <Badge key={tone} tone={tone} variant="solid" size="sm">
              {tone}
            </Badge>
          ))}
        </div>
      </Section>

      {/* ---------------- Cards ---------------- */}
      <Section title="Card" tone="surface">
        <div className="card-grid">
          <Card>
            <CardHeader>
              <h3>Surface</h3>
              <Badge tone="gold">Best Seller</Badge>
            </CardHeader>
            <p>The default panel: warm white on cream, hairline border, soft shadow.</p>
            <CardFooter>
              <Button size="sm">Action</Button>
              <Button size="sm" variant="ghost">
                Cancel
              </Button>
            </CardFooter>
          </Card>

          <Card tone="muted">
            <h3>Muted</h3>
            <p>Wall pink. Good for callouts and summary panels.</p>
          </Card>

          <Card tone="outline" elevation="none">
            <h3>Outline</h3>
            <p>Transparent with a stronger border. Good on an already-white surface.</p>
          </Card>

          <Card interactive elevation="md">
            <h3>Interactive</h3>
            <p>
              Lifts on hover and rings on focus-within. Always put a real{' '}
              <a href="#main">link</a> inside.
            </p>
          </Card>
        </div>
      </Section>

      {/* ---------------- Images ---------------- */}
      <Section
        title="Images"
        description="Final photography does not exist yet. Every slot reserves its space and falls back to the branded placeholder."
      >
        <SectionHeading as="h3" size="sm" title="Aspect ratios" />
        <div className="media-grid">
          {(
            [
              ['square', 'Kunafa Pistachio Cheesecake'],
              ['portrait', 'Three-tier celebration cake'],
              ['landscape', 'Assorted celebration cakes'],
              ['wide', "Urja's Bakehouse storefront"],
            ] as const
          ).map(([ratio, description]) => (
            <div key={ratio}>
              <PlaceholderImage ratio={ratio} alt={description} rounded="card" />
              <p className="media-caption">
                <span className="type-label">{ratio}</span>
                {description}
              </p>
            </div>
          ))}
        </div>

        <Divider spacing="lg" />

        <SectionHeading
          as="h3"
          size="sm"
          title="Fallback behaviour"
          description="A missing file id and a broken URL both resolve to the same placeholder, at the same size."
        />
        <div className="media-grid">
          <div>
            <ProductImage alt="Chocolate Walnut Brownie with Nutella" />
            <p className="media-caption">
              <span className="type-label">no fileId</span>ProductImage
            </p>
          </div>

          <div>
            <ContentImage ratio="square" alt="Urja holding a tray of freshly baked cupcakes" />
            <p className="media-caption">
              <span className="type-label">no fileId</span>ContentImage
            </p>
          </div>

          <div>
            <AppImage
              src="/placeholders/this-file-does-not-exist.jpg"
              alt="Deliberately broken image source"
              rounded="card"
            />
            <p className="media-caption">
              <span className="type-label">onError</span>Broken URL
            </p>
          </div>

          <div>
            <AppImage
              src="/placeholders/bakehouse-mark.svg"
              alt="The placeholder mark loaded as a real image"
              fit="contain"
              rounded="card"
            />
            <p className="media-caption">
              <span className="type-label">loads</span>Real &lt;img&gt;, fit=contain
            </p>
          </div>
        </div>

        <Divider spacing="lg" />

        <SectionHeading as="h3" size="sm" title="Small slots" />
        <div className="chip-row">
          <div style={{ width: 64 }}>
            <PlaceholderImage ratio="square" alt="Cart line item thumbnail" rounded="sm" />
          </div>
          <div style={{ width: 96 }}>
            <PlaceholderImage ratio="square" alt="Gallery thumbnail" rounded="sm" />
          </div>
          <div style={{ width: 72 }}>
            <PlaceholderImage ratio="square" alt="Urja's avatar" rounded="circle" label={false} />
          </div>
        </div>
      </Section>

      {/* ---------------- Forms ---------------- */}
      <Section title="Form controls" description="Labels, hints, errors and ARIA wiring are handled by FormField.">
        <div className="form-grid">
          <Input label="First name" placeholder="Urja" required />
          <Input label="Email" type="email" hint="We'll send your order confirmation here." required />
          <Input label="Phone" type="tel" error="Enter a valid phone number." defaultValue="123" />
          <Input label="Search" hideLabel placeholder="Search treats…" iconStart={<CartIcon />} />
          <Input label="Weight" iconEnd="kg" defaultValue="1" optional />
          <Input label="Disabled" disabled defaultValue="Not editable" />

          <Select label="Flavour" placeholder="Choose a flavour" required>
            <option value="chocolate-truffle">Chocolate Truffle</option>
            <option value="vanilla">Vanilla</option>
            <option value="red-velvet">Red Velvet</option>
            <option value="butterscotch">Butterscotch</option>
          </Select>

          <Select label="Sort by" defaultValue="featured">
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </Select>
        </div>

        <Divider spacing="lg" />

        <div className="form-grid">
          <Textarea
            label="Message on the cake"
            hint="Written in icing by hand."
            maxLength={100}
            showCount
            optional
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />

          <Textarea label="Order notes" placeholder="Anything we should know?" optional />
        </div>

        <Divider spacing="lg" />

        <div className="form-grid">
          <div className="stack">
            <Checkbox label="Email me order updates" defaultChecked />
            <Checkbox label="Eggless only" description="Filters out anything containing egg." />
            <Checkbox label="Select all" indeterminate />
            <Checkbox label="Unavailable option" disabled />
            <Checkbox label="Terms and conditions" error="You must accept the terms to continue." />
          </div>

          <RadioGroup label="Pickup window" hint="All pickups are from the bakehouse." required>
            <Radio name="pickup" value="morning" label="10:00 AM – 12:00 PM" defaultChecked />
            <Radio name="pickup" value="afternoon" label="2:00 PM – 4:00 PM" description="Most popular" />
            <Radio name="pickup" value="evening" label="5:00 PM – 7:00 PM" disabled />
          </RadioGroup>
        </div>
      </Section>

      {/* ---------------- Feedback ---------------- */}
      <Section title="Loading and feedback" tone="surface">
        <SectionHeading as="h3" size="sm" title="Skeleton" />
        <div className="card-grid">
          <Card>
            <SkeletonGroup label="Loading product">
              <Skeleton shape="rect" height="140px" radius="md" />
              <Skeleton shape="text" lines={3} />
              <Skeleton shape="text" width="30%" />
            </SkeletonGroup>
          </Card>

          <Card>
            <div className="skeleton-row">
              <Skeleton shape="circle" />
              <div style={{ flex: 1 }}>
                <Skeleton shape="text" width="50%" />
                <Skeleton shape="text" lines={2} />
              </div>
            </div>
          </Card>
        </div>

        <Divider spacing="lg" />

        <SectionHeading as="h3" size="sm" title="EmptyState" />
        <Card padding="none" elevation="none" tone="outline">
          <EmptyState
            bordered={false}
            icon={<CartIcon />}
            title="Your cart is empty"
            description="Nothing here yet. Have a look at this week's bakes and add something sweet."
            action={<Button>Browse the shop</Button>}
            secondaryAction={<Button variant="ghost">View cakes</Button>}
          />
        </Card>

        <Divider spacing="lg" />

        <SectionHeading as="h3" size="sm" title="ErrorState" />
        <Card padding="md" elevation="none" tone="outline">
          <ErrorState
            bare
            size="sm"
            error={new Error('Example failure — shown in development only')}
            onRetry={() => undefined}
          />
        </Card>
      </Section>

      <Section spacing="lg">
        <Container width="narrow">
          <p className="type-label">End of gallery — development build only.</p>
        </Container>
      </Section>
    </>
  )
}
