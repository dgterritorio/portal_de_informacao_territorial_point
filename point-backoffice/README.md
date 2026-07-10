# PoInT Backoffice Portal

Admin portal for the Portal de Informação Territorial (PoInT) system.

## Features

- 🔐 **Authentication & Authorization**
  - JWT-based authentication
  - Role-based access control (ADMIN, EDITOR, VIEWER)
  - Secure token management with automatic refresh

- 📊 **Analytics Dashboard**
  - Search trends visualization
  - Top 10 search queries
  - API performance metrics
  - Response time tracking

- 👥 **User Management**
  - Create, edit, and delete users
  - Enable/disable user accounts
  - Role assignment
  - User activity tracking

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Data Fetching**: SWR
- **HTTP Client**: Axios
- **Authentication**: JWT with jwt-decode

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Backend API running (via nginx reverse proxy or directly)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
Create a `.env.local` file:
```env
# Via nginx reverse proxy (recommended for Docker)
NEXT_PUBLIC_API_BASE_URL=https://localhost/api
NEXT_PUBLIC_KEYCLOAK_URL=https://localhost/auth
NEXT_PUBLIC_KEYCLOAK_REALM=point-backoffice
NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=point-backoffice
NEXT_PUBLIC_BASE_PATH=/backoffice

# For local development without nginx
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8081
# NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8180
# NEXT_PUBLIC_BASE_PATH=
```

3. Run the development server:
```bash
npm run dev
```

The application will be available at:
- **With nginx**: [https://localhost/backoffice](https://localhost/backoffice)
- **Local dev**: [http://localhost:3001](http://localhost:3001)

### Default Credentials

- **Username**: `admin`
- **Password**: `admin123`

## Project Structure

```
point-backoffice/
├── app/
│   ├── dashboard/
│   │   ├── analytics/      # Analytics page with charts
│   │   ├── users/          # User management page
│   │   ├── layout.tsx      # Dashboard layout with sidebar
│   │   └── page.tsx        # Dashboard home page
│   ├── login/
│   │   └── page.tsx        # Login page
│   ├── layout.tsx          # Root layout with AuthProvider
│   └── page.tsx            # Root redirect page
├── contexts/
│   └── AuthContext.tsx     # Authentication context
├── lib/
│   ├── api.ts              # API client with interceptors
│   └── auth.ts             # Auth utilities (token management)
├── middleware.ts           # Route protection middleware
└── .env.local              # Environment configuration
```

## Available Scripts

- `npm run dev` - Start development server on port 3001
- `npm run build` - Build for production
- `npm start` - Start production server on port 3001
- `npm run lint` - Run ESLint

## Features Overview

### Dashboard
- Overview statistics (total searches, avg response time)
- Quick links to analytics and user management
- Real-time data updates

### Analytics
- **Search Trends**: Line chart showing search volume and response times over 7 days
- **Top Queries**: Bar chart of the 10 most searched queries
- **Performance Metrics**: Table showing API endpoint performance

### User Management
- **All user management is handled by Keycloak**
- Access Keycloak Admin Console: https://localhost/auth/admin
- Manage users, roles, and permissions through Keycloak UI
- No user management functionality in the backoffice

## API Integration

The backoffice connects to the following backend endpoints:

### Authentication
- **Authentication is handled by Keycloak OAuth2/OIDC**
- Login redirects to Keycloak login page
- JWT tokens are issued by Keycloak
- Automatic token refresh handled by Keycloak

### Analytics
- `GET /api/admin/stats/searches` - Search analytics
- `GET /api/admin/stats/top-queries` - Top queries
- `GET /api/admin/stats/performance` - Performance metrics

## Security

- **OAuth2/OIDC authentication via Keycloak**
- JWT tokens from Keycloak
- Automatic token refresh
- Protected routes with Keycloak authentication
- Role-based access control (ADMIN, EDITOR, VIEWER)
- Roles managed in Keycloak

## Development

### Adding New Pages

1. Create a new page in `app/dashboard/your-page/page.tsx`
2. Add navigation link in `app/dashboard/layout.tsx`
3. Implement the page component with data fetching using SWR

### Adding New API Endpoints

1. Add the API method in `lib/api.ts`
2. Use SWR for data fetching in your component:
```typescript
const { data, error, isLoading } = useSWR('cache-key', apiMethod);
```

## Troubleshooting

### Port Already in Use
If port 3001 is already in use, the app will automatically try the next available port.

### API Connection Issues
- Ensure the backend is running (via nginx at `https://localhost/api` or directly at `http://localhost:8081`)
- Check CORS configuration in the backend
- Verify the `NEXT_PUBLIC_API_BASE_URL` in `.env.local`

### Authentication Issues
- Clear localStorage and try logging in again
- Check if the JWT token is expired
- Verify backend authentication endpoints are working

## Production Deployment

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

3. Or use Docker (see Docker section in main README)

## License

This project is part of the PoInT (Portal de Informação Territorial) system.
