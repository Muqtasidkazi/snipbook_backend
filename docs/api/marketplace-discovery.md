# Marketplace discovery contract

Slice 2 exposes public, read-only salon and barber discovery under `/api/v1/marketplace/stores`.

## Endpoints

- `GET /marketplace/stores` — paginated discovery. Optional filters: `search`, `city`, `area`, `category`, `minRating`, `latitude`, `longitude`, `radiusKm`, `sort`, `page`, and `limit`.
- `GET /marketplace/stores/:idOrSlug` — salon details with active services and active barber profiles.
- `GET /marketplace/stores/:idOrSlug/barbers/:barberId` — one active barber profile scoped to the salon.

Canonical seeded category filters are `barbershop`, `hair`, `beard`, and `combo`. Display labels such as “Haircut” map to `hair` rather than being sent verbatim.

Latitude and longitude must be provided together. Distance sorting requires coordinates. Location searches use the store `2dsphere` index and default to a 10 km radius. Text, city/area, category and rating filters are evaluated by MongoDB; client results are never authoritative.

In development, application startup idempotently creates four test salons. Production never runs this seed path.

## Manual test

1. Start the backend and open `http://localhost:3000/docs`.
2. Run `discoverStores` with `city=Mumbai`; expect three salons.
3. Add `area=Bandra`; expect The Grooming Lab.
4. Run with `latitude=19.0596`, `longitude=72.8295`, `sort=distance`; expect distance values.
5. Copy a returned `slug` into `getStoreDetail`; expect services and barbers.
6. Copy a returned barber ID into `getBarberDetail`; expect the same active profile.
7. Supply a barber ID from another store; expect `BARBER_NOT_FOUND` with HTTP 404.
8. Supply latitude without longitude; expect `LOCATION_COORDINATES_INCOMPLETE` with HTTP 400.
