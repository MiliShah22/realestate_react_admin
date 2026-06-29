# Estatiq Admin Panel

A full-featured real estate admin panel built with **React + Vite + Recharts**.

## 🎨 Theme: Dark Wine / Forest Green / Rose Gold
- Primary: Deep wine `#6B1A2A`
- Accent: Forest green `#2D6A4F`
- Rose: Rose gold `#C9627A`
- Warm gold: `#C9A227`

## 🔐 Demo Login
| Field    | Value               |
|----------|---------------------|
| Email    | admin@estatiq.in    |
| Password | Admin@123           |

## 🚀 Setup
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production dist/
```

## 📄 Pages (9 total)
| Route         | Page              | Features                                              |
|---------------|-------------------|-------------------------------------------------------|
| `/login`      | Login             | Demo credentials, eye toggle, auto-fill               |
| `/dashboard`  | Dashboard         | KPI cards, area/bar/pie charts, activity feed         |
| `/properties` | Properties        | CRUD table, search, filter, modal add/edit, bulk ops  |
| `/users`      | Users             | Customer + franchise list, status management          |
| `/franchises` | Franchises        | Partner management, stats, commission tracking        |
| `/leads`      | Leads             | Status tabs, inline status change, bulk delete        |
| `/reviews`    | Reviews           | Approve/reject/flag, star ratings, moderation         |
| `/reports`    | Reports           | Revenue, leads, city analytics, export                |
| `/settings`   | Settings          | Profile, password, 2FA, notifications, roles, APIs    |

## 🧩 Tech Stack
- React 18 · Vite 5 · React Router v6
- Recharts (AreaChart, BarChart, LineChart, PieChart)
- Tabler Icons (webfont CDN)
- Inter font (Google Fonts CDN)
- Pure CSS variables for full theme control (`src/index.css` `:root`)
