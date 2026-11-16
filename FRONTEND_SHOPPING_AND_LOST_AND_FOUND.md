# Shopping & Lost-and-Found — seed data + frontend notes

This note covers the dummy data added to the **Shopping (marketplace)** and **Lost & Found**
modules in `src/common/database/seed.ts`, plus the endpoints the app screens hit.

Base URL for every path below: **`/api/{API_VERSION}`** (default `/api/v1`).

---

## 1. How to load the data

The seed is **idempotent** — it skips the whole run if a city named `Bangalore` already exists.
So to pick up this new data you must reseed from a clean DB:

```bash
npm run seed
```

If you've already seeded before, drop the DB (or delete the `Bangalore` city and its dependents)
first, then run `npm run seed` again.

### Demo logins (all seeded users)
- End users password: `Passw0rd!` — e.g. `priya.sharma@seed.patmypets.in`,
  `rahul.verma@seed.patmypets.in`, `ananya.s@seed.patmypets.in`,
  `sourav.das@seed.patmypets.in`, `meera.roy@seed.patmypets.in`
- Admin (approve/reject lost-and-found): `admin@seed.patmypets.in` / `Admin@12345`

Images are `https://picsum.photos/seed/...` placeholders, so they always render.

---

## 2. Shopping (marketplace)

### Seeded products (now ~22, every category + an out-of-stock item)
| Category | Examples |
|---|---|
| `FOOD` | Royal Canin Adult 3kg, Pedigree Puppy 3kg, Whiskas Cat Food 1.2kg, Jerky Treats |
| `PHARMACY` | Multivitamin, Flea & Tick Spray, Dewormer Tablets, Joint Supplement |
| `GROOMING_SUPPLIES` | Oatmeal Dog Shampoo, Slicker Brush, Nail Clipper |
| `ACCESSORIES` | Pet Bed, Safety Collar, Nylon Leash, Steel Bowl, **Dog Raincoat (stock = 0, sold out)** |
| `TOYS` | Rope Toy, Squeaky Ball, Chew Bone |
| `OTHER` | Clumping Cat Litter 5kg, Pee Pads (30 pack) |

Each product has `name, description, category, price, mrp, images[], stock, sku`.
The raincoat is intentionally `stock: 0` so you can test the **sold-out** UI.

### Seeded carts
- **Rahul** — 3-line cart (dog food, 2× leash, shampoo)
- **Priya** — 2× cat food

### Seeded orders (one per status, so all status chips render)
| User | Status | Payment |
|---|---|---|
| Priya | `DELIVERED` | WALLET / PAID |
| Rahul | `SHIPPED` | RAZORPAY / PAID |
| Ananya | `PENDING` | COD / PENDING |
| Sourav | `CONFIRMED` | RAZORPAY / PAID |
| Rahul | `CANCELLED` | WALLET / REFUNDED |

Plus product **reviews** on the cat food and leash.

### Endpoints
**Products** (`/products`) — browse is public:
- `GET /products` — search/list. Query: `q`, `category`, `minPrice`, `maxPrice`, `page`, `limit` (confirm exact names in `product.validators.ts`)
- `GET /products/:id`
- `POST /products`, `PUT /products/:id`, `DELETE /products/:id` — admin

**Cart** (`/cart`, all auth):
- `GET /cart`
- `POST /cart/items` `{ productId, quantity }`
- `PUT /cart/items/:productId` `{ quantity }`
- `DELETE /cart/items/:productId`
- `DELETE /cart` — clear
- `POST /cart/apply-coupon` `{ code }` · `DELETE /cart/coupon`

**Wishlist** (`/wishlist`, all auth):
- `GET /wishlist` · `POST /wishlist/:productId` · `DELETE /wishlist/:productId`

**Orders** (`/orders`, all auth):
- `POST /orders` — place order
- `GET /orders` — my orders (query `status`, paging)
- `GET /orders/:id`
- `PATCH /orders/:id/status` · `PATCH /orders/:id/mark-cod-paid`

Coupons seeded: `WELCOME10`, `PETCARE20`.

---

## 3. Lost & Found

### Seeded posts (10, across 3 locations + all statuses)
| Reporter | Type | Pet | Location | Approval / Status |
|---|---|---|---|---|
| Ananya | LOST | Tommy (Husky) | Bangalore | APPROVED |
| Priya | LOST | Bella (Beagle) | Bangalore | APPROVED |
| Rahul | FOUND | Cat | Bangalore | PENDING |
| Rahul | LOST | Shadow (Persian) | Bangalore | APPROVED / **RESOLVED** |
| Priya | LOST | Rocky (GSD) | Kolkata | APPROVED |
| Rahul | FOUND | Labrador | Kolkata | APPROVED |
| Sourav | LOST | Bruno (Pariah) | Digha | APPROVED |
| Meera | FOUND | Kitten | Digha | PENDING |

Public feed (`GET /lost-and-found`) only returns **APPROVED** posts; `PENDING` ones show up for
admin via `/lost-and-found/pending`. There's at least one APPROVED LOST, APPROVED FOUND, a
RESOLVED, and PENDING post in each relevant area so every card/filter state has data.

Fields: `type (LOST|FOUND)`, `petName`, `species`, `breed`, `age`, `gender (MALE|FEMALE|UNKNOWN)`,
`rewardAmount`, `description`, `photoUrls[]`, `lastSeenLocation {type:Point, coordinates:[lng,lat]}`,
`contactPhone`, `status (ACTIVE|RESOLVED)`, `approvalStatus (PENDING|APPROVED|REJECTED)`.

### Endpoints
- `GET /lost-and-found` — public feed. Query: `type` (`LOST`/`FOUND`), `lat`, `lng`,
  `radiusMeters`, `page`, `limit`. **Pass `lat`/`lng` for the nearby feed** — e.g. Bangalore
  `12.9352,77.6146`, Kolkata `22.5754,88.4798`, Digha `21.6745,87.5593`.
- `GET /lost-and-found/:id`
- `POST /lost-and-found` (auth) — new post. Body note: pass location as
  `coordinates: [lng, lat]` (not a nested object). New posts start `PENDING`.
- `PATCH /lost-and-found/:id/resolve` (auth, owner) — mark reunited
- `DELETE /lost-and-found/:id` (auth, owner)
- Admin: `GET /lost-and-found/pending`, `PATCH /:id/approve`, `PATCH /:id/reject` `{ reason }`

Full request/response examples live in Swagger at **`/api-docs`** (JSON at `/api-docs.json`).
