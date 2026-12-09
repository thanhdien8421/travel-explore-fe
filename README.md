# Travel Explore - Khám phá Việt Nam 🏙️

A modern, responsive travel exploration website for Vietnam. Built with Next.js 15, TypeScript, and Tailwind CSS, inspired by Atlas Obscura's design principles.

## ✨ Features

### 🧭 Enhanced Navigation
- **Responsive Navigation Bar** - Clean, sticky navigation with mobile-first design
- **Global Search** - Popup search functionality with suggestions
- **Smart Routing** - Seamless navigation between pages

### 🎨 Modern UI Components
- **Hero Section** - Dynamic featured place showcase with auto-rotation
- **Enhanced Location Cards** - Beautiful cards with hover effects and ratings
- **Search Bar** - Advanced search with popup suggestions and smooth animations
- **Loading States** - Engaging loading animations and error handling

### 🔍 Core Functionality
1. **Tourist Search** - Users can search for locations, attractions, and experiences
2. **Content Management** - Admin and users can post information about locations
3. **Detailed Views** - Comprehensive location information and details

### 🎯 Atlas Obscura Inspired Features
- **Place of the Day** - Featured location showcase in hero section
- **Responsive Grid Layout** - Clean, organized location displays
- **Search Suggestions** - Quick access to popular destinations
- **Premium Visual Design** - Modern gradients, shadows, and animations

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm, yarn, pnpm, or bun

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd travel-explore-fe
```

2. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

3. Run the development server:
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

4. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 🧪 Testing

| Command | What it checks |
| --- | --- |
| `npm test` | Unit tests for `src/lib` (Vitest, no browser or network): API client error/logout rules, map tile fallback, SVG pins, image compression maths, HTML escaping |
| `npm run test:e2e` | Browser smoke tests (Playwright, using the **installed Chrome**; `PW_CHANNEL=msedge` for Edge) |

Browser tests against a local stack (API on :8000 via `npm run dev` in `travel-explore-be`):

```bash
# build into a separate folder so it does not clash with a running `npm run dev`
NEXT_DIST_DIR=.next-e2e NEXT_PUBLIC_API_URL=http://localhost:8000 npm run build
NEXT_DIST_DIR=.next-e2e npx next start -p 3100 &
FE_URL=http://localhost:3100 DEMO_PASSWORD=... npm run test:e2e
```

Against the deployment: `FE_URL=https://travel-explore-fe.vercel.app API_URL=https://travel-explore-be.vercel.app DEMO_PASSWORD=... npm run test:e2e`.
They cover the home page, list sorting/search, place detail, the map (one pin per place with coordinates, popups, `?q=`, and the map still working with openstreetmap.org blocked), every role's pages opening without being logged out or showing broken images, and the address lookup on the add-place form. Without `DEMO_PASSWORD` the signed-in tests are skipped. Nothing is written to the database.

## 🗺️ Maps

All Leaflet maps use `src/lib/map.ts`:

- **Tiles:** openstreetmap.org (Vietnamese labels), then OpenStreetMap France (tile.openstreetmap.fr, French labels). Some Vietnamese ISPs (e.g. VNPT DNS) do not resolve `*.openstreetmap.org`; if a provider fails 3 tiles before loading any, the map switches to the next one by itself. A VPN also works around the block. Set `NEXT_PUBLIC_MAP_TILE_URL` to put your own tile server first.
- **Pins** are inline SVG, so nothing is downloaded from GitHub or cdnjs.
- **Address search** in the location picker goes through the API (`/api/geocode/*`), not straight to Nominatim.

## 🖼️ Images

- Place images live in Supabase Storage and are served through `next/image`, which resizes them and keeps the result for 30 days (`images.minimumCacheTTL`).
- Photos over 400 KB are shrunk in the browser to at most 1920 px JPEG before upload (`src/lib/image-compress.ts`).
- If a storage upload fails, the image row the API created for it is deleted again, so places do not show broken images.

## ⚡ Rendering

- The home page and place pages (`/locations/[slug]`) are rendered on the server and cached as static HTML, rebuilt at most once a minute (`revalidate = 60`, helpers in `src/lib/server-api.ts`). Their data is in the first response, so the browser makes no API call for it. If the API cannot be reached during a rebuild, the page loads the data in the browser instead.
- The auth provider does not hold pages back while it reads the saved login; signed-in areas wait for it in their route guards, and client code that needs the token on first load should wait for `isLoading` from `useAuth()`.
- Popups (login, register, search, review, add to plan) and the place map are loaded with `next/dynamic` only when opened or shown.

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx           # Home page with hero and featured locations
│   ├── layout.tsx         # Root layout
│   ├── globals.css        # Global styles and animations
│   ├── locations/         # Location-related pages
│   │   ├── page.tsx      # All locations listing
│   │   ├── [id]/         # Dynamic location details
│   │   └── add/          # Add new location
│   └── admin/             # Admin panel
├── components/            # Reusable UI components
│   ├── nav-bar.tsx       # Enhanced navigation component
│   ├── hero-section.tsx  # Featured place showcase
│   ├── search-bar.tsx    # Advanced search with popup
│   └── location-card.tsx # Enhanced location cards
├── lib/                  # Utilities and API
│   └── api.ts           # API service layer
└── public/              # Static assets
    └── images/          # Location images
```

## 🎨 Design Improvements

### Navigation Enhancements
- **Sticky Header** - Always accessible navigation
- **Mobile Responsive** - Hamburger menu for mobile devices
- **Search Integration** - Quick search access from navigation
- **Active States** - Clear indication of current page

### Visual Enhancements
- **Hero Section** - Dynamic background with featured locations
- **Enhanced Cards** - Improved layout with better imagery and ratings
- **Smooth Animations** - Hover effects and transitions
- **Loading States** - Professional loading animations
- **Error Handling** - User-friendly error messages

### UX Improvements
- **Search Suggestions** - Popular destinations for quick access
- **Filter Options** - Category and sorting filters
- **Pagination** - Easy navigation through location lists
- **Responsive Design** - Optimized for all device sizes

## 🛠️ Technologies Used

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **React Hooks** - Modern React patterns
- **CSS Animations** - Custom animations and transitions

## 📱 Responsive Design

The application is fully responsive and optimized for:
- **Desktop** (1200px+)
- **Tablet** (768px - 1199px)
- **Mobile** (320px - 767px)

## 🎯 Key Features Implementation

### 1. Tourist Search
- Advanced search bar with popup functionality
- Search suggestions for popular destinations
- Real-time search results
- Category filtering

### 2. Content Management
- Add new locations functionality
- Admin panel access
- Location details management
- Image upload and management

### 3. Location Details
- Comprehensive location information
- Rating and review system
- Image galleries
- Location mapping integration

## 🚀 Future Enhancements

- [ ] User authentication and profiles
- [ ] Advanced filtering and sorting
- [ ] Map integration
- [ ] User reviews and ratings
- [ ] Social sharing features
- [ ] Offline support
- [ ] Multi-language support

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

