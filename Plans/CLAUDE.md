PROJECT: Urja's Bakehouse

IMPORTANT WORKING RULES

Work only on the feature described in this prompt.

Do NOT implement future features unless they are necessary for the current task.

Before changing code:

1. Inspect the existing repository.
2. Understand what has already been implemented.
3. Reuse existing architecture/components.
4. Do not rewrite working functionality unnecessarily.

After implementing:

1. Run TypeScript checks if configured.
2. Run lint if configured.
3. Run tests relevant to the feature if configured.
4. Run npm run build.
5. Fix errors caused by your changes.
6. Briefly summarize files changed and anything I must configure manually.

Keep the application production-oriented.

Do not:

- introduce unnecessary dependencies
- hardcode secrets
- suppress TypeScript errors
- duplicate components
- add mock APIs pretending to be real
- replace existing working architecture without justification

DESIGN

Follow Urja's Bakehouse brand:

Main Bakehouse Pink: #E9788B
Light Pink: #F4A9B2
Wall Pink: #F8D5D5
Background Cream: #FFF3E7
Counter/Wood: #C98F68
Warm Peach: #F2AA78
Hair/Dark Brown: #493027
Chocolate: #70402D
Muted Blue: #4776A7
Gold Accent: #E7A72C
Plant Green: #78986B
Outline: #392D2A
Warm White: #FFFDF8

Visual direction:

- charming
- warm
- handcrafted
- premium
- cute but not childish
- clean 2D bakery aesthetic
- soft rounded shapes
- restrained pink
- cream backgrounds
- chocolate/brown text
- subtle gold/blue/green accents
- no neon colors
- no heavy gradients
- no yellow color cast
- no generic SaaS appearance

REFERENCE INSPIRATION:
https://bunners.ca/
https://cakeslice.ca/

Use them only for UX/layout inspiration.
Do not copy their design or content.

IMAGES

We do NOT have final photography or website artwork yet.

Do not search for stock images.
Do not download random images.
Do not use external image URLs.

For every place where an image will eventually appear:

- create/use a reusable local placeholder image
- use a real <img> element where appropriate
- always provide meaningful descriptive alt text
- preserve the intended aspect ratio
- keep image replacement easy later

Examples of alt text:

"Urja holding a tray of freshly baked cupcakes"
"Kunafa Pistachio Cheesecake"
"Chocolate Walnut Brownie with Nutella"
"Urja's Bakehouse storefront"
"Assorted celebration cakes"

Create a reusable PlaceholderImage / ProductImage abstraction if useful.

Final images will be generated and replaced AFTER the website design is complete.

APPWRITE

Use Appwrite as backend.

Never expose privileged Appwrite API keys in Vite/frontend code.

STRIPE

Stripe will be integrated later.
Do not implement Stripe until specifically requested.

Keep everything extensible for future features.
