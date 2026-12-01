# EstateAura REST API Reference

Base URL: `http://127.0.0.1:5000/api`

Protected endpoints expect:
```http
Authorization: Bearer <access_token>
```

---

## 1. Health Check
- `GET /api/health` → `200 OK`

## 2. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a `USER` or `AGENT` (`ADMIN` blocked with `403`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return `access_token`, `refresh_token`, and `user` |
| `GET` | `/api/auth/profile` | JWT | Fetch authenticated user profile |
| `PUT` | `/api/auth/profile` | JWT | Update name, phone, city, bio, agency name, or password |
| `POST` | `/api/auth/refresh` | Refresh JWT | Issue a fresh `access_token` |

## 3. Properties (`/api/properties`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/properties` | Public | List `APPROVED` properties with query filters (`search`, `city`, `locality`, `listing_type`, `property_type`, `min_price`, `max_price`, `bedrooms`, `bathrooms`, `min_area`, `max_area`, `furnishing`, `featured`, `sort`, `page`, `per_page`) |
| `GET` | `/api/properties/amenities` | Public | List available property amenities |
| `GET` | `/api/properties/<id>` | Public / Owner / Admin | Get full property details + similar properties (`PENDING`/`REJECTED` visible only to owner or `ADMIN`) |
| `GET` | `/api/properties/my-listings` | JWT | Get properties submitted by the authenticated user |
| `POST` | `/api/properties` | JWT | Create a new listing (`multipart/form-data` with multiple `images`, or JSON). Always saved with `status='PENDING'` |
| `PUT` | `/api/properties/<id>` | Owner or Admin | Update property details and/or append new images |
| `DELETE` | `/api/properties/<id>` | Owner or Admin | Delete property and its uploaded local files |
| `DELETE` | `/api/properties/<id>/images/<image_id>` | Owner or Admin | Delete a single property image |

## 4. Favourites (`/api/favourites`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/favourites` | JWT | List current user's saved favourite properties |
| `POST` | `/api/favourites/<property_id>` | JWT | Add a property to favourites |
| `DELETE` | `/api/favourites/<property_id>` | JWT | Remove a property from favourites |

## 5. Enquiries (`/api/enquiries`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/enquiries` | JWT | Submit an enquiry for a property |
| `GET` | `/api/enquiries/my-enquiries` | JWT | List enquiries sent by current user |
| `GET` | `/api/enquiries/received` | JWT | List enquiries received for properties owned by current user/agent |

## 6. Contact (`/api/contact`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/contact` | Public | Store a concierge contact form message in `contact_messages` |
| `GET` | `/api/contact` | Admin | View all submitted contact messages |

## 7. Admin (`/api/admin`)

All endpoints require role `ADMIN`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Marketplace totals (`total_users`, `total_agents`, `total_properties`, `pending_properties`, `approved_properties`, `total_enquiries`) + recent enquiries |
| `GET` | `/api/admin/users` | List users (optional `?role=USER` or `?role=AGENT`) |
| `DELETE` | `/api/admin/users/<id>` | Delete a user or agent account |
| `GET` | `/api/admin/properties` | List all properties across all statuses (optional `?status=PENDING|APPROVED|REJECTED`) |
| `PUT` | `/api/admin/properties/<id>/approve` | Approve property (`status = 'APPROVED'`) |
| `PUT` | `/api/admin/properties/<id>/reject` | Reject property (`status = 'REJECTED'`) |
