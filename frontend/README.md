# Hotel ROMANIA - Next.js Frontend

Frontend application for Hotel ROMANIA built with Next.js 14, connecting to Django backend.

## Features

- ✅ Next.js 14 App Router
- ✅ API integration with Django backend
- ✅ CRUD operations for Rooms, Bookings, Reviews
- ✅ Authentication (Login/Register)
- ✅ Responsive design
- ✅ Type-safe API calls

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_API_TIMEOUT=30000
```

Update `NEXT_PUBLIC_API_URL` to match your Django backend URL.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
frontend/hotel-romania-react/
├── app/                    # Next.js App Router pages
│   ├── layout.js          # Root layout
│   ├── page.js            # Home page (redirects to /login)
│   ├── login/             # Login page
│   ├── signup/            # Signup page
│   ├── home/              # Home page
│   ├── search/            # Search results
│   ├── hotel/[id]/        # Hotel/Room detail
│   ├── booking/           # Booking form
│   └── ...
├── src/
│   ├── lib/
│   │   ├── api/          # API service layer
│   │   │   ├── client.js # Axios instance
│   │   │   ├── auth.js   # Auth API
│   │   │   ├── rooms.js  # Rooms CRUD
│   │   │   ├── bookings.js # Bookings CRUD
│   │   │   └── reviews.js # Reviews CRUD
│   │   ├── hooks/        # Custom React hooks
│   │   │   ├── useAuth.js
│   │   │   ├── useRooms.js
│   │   │   └── useBookings.js
│   │   └── config/       # Configuration
│   │       └── api.js    # API endpoints
│   ├── features/         # Feature-based components
│   │   ├── auth/
│   │   ├── booking/
│   │   ├── home/
│   │   ├── hotel/
│   │   └── search/
│   └── shared/           # Shared components
└── public/              # Static assets
```

## API Integration

### API Client

The API client (`src/lib/api/client.js`) handles:
- Authentication tokens (Bearer token)
- Token refresh on 401 errors
- Request/response interceptors
- Error handling

### API Endpoints

All endpoints are configured in `src/lib/config/api.js`. Default endpoints:

- **Auth**: `/api/auth/login/`, `/api/auth/register/`, etc.
- **Rooms**: `/api/rooms/`, `/api/rooms/{id}/`, etc.
- **Bookings**: `/api/bookings/`, `/api/bookings/{id}/`, etc.
- **Reviews**: `/api/reviews/`, `/api/reviews/{id}/`, etc.

### Using API in Components

```javascript
import { useRooms } from '@/lib/hooks/useRooms';
import { useAuth } from '@/lib/hooks/useAuth';

function MyComponent() {
  const { rooms, loading, error } = useRooms();
  const { user, login, logout } = useAuth();
  
  // Use rooms, loading, error states
}
```

## Django Backend Requirements

The Django backend should provide these endpoints:

### Authentication
- `POST /api/auth/login/` - Login
- `POST /api/auth/register/` - Register
- `POST /api/auth/logout/` - Logout
- `GET /api/auth/me/` - Get current user

### Rooms
- `GET /api/rooms/` - List rooms
- `GET /api/rooms/{id}/` - Get room detail
- `POST /api/rooms/` - Create room (admin)
- `PATCH /api/rooms/{id}/` - Update room (admin)
- `DELETE /api/rooms/{id}/` - Delete room (admin)
- `GET /api/rooms/search/` - Search rooms

### Bookings
- `GET /api/bookings/` - List bookings
- `GET /api/bookings/my/` - Get user's bookings
- `GET /api/bookings/{id}/` - Get booking detail
- `POST /api/bookings/` - Create booking
- `PATCH /api/bookings/{id}/` - Update booking
- `DELETE /api/bookings/{id}/` - Cancel booking

### Reviews
- `GET /api/reviews/` - List reviews
- `GET /api/reviews/room/{roomId}/` - Get reviews by room
- `POST /api/reviews/` - Create review
- `PATCH /api/reviews/{id}/` - Update review
- `DELETE /api/reviews/{id}/` - Delete review

## Authentication

Authentication tokens are stored in `localStorage`:
- `access_token` - JWT access token
- `refresh_token` - JWT refresh token
- `user` - User object (JSON stringified)

The API client automatically adds the Bearer token to requests and handles token refresh.

## Fallback Data

If the API is unavailable, the app falls back to static data from `src/data/roomsData.js` to ensure the UI remains functional.

## Build for Production

```bash
npm run build
npm start
```

## Notes

- All API calls return `{ success: boolean, data?: any, error?: any }`
- Components handle loading and error states gracefully
- Layout is preserved - no breaking changes to existing styles
- All routes are converted to Next.js App Router structure

