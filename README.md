# Smart Inventory & Analytics Platform

A production-quality inventory management system built with Node.js, Express, EJS, and SQLite.

## Features

- **Real-time Analytics**: Built-in dashboard with Chart.js visualizations.
- **Premium UI**: Dark-mode first design with glassmorphism and GSAP animations.
- **Inventory Management**: Full CRUD for products with real-time stock updates.
- **Responsive**: Fully optimized for Desktop, Tablet, and Mobile.
- **Persistent Data**: SQLite-powered backend for reliable data storage.

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: SQLite (via better-sqlite3)
- **Frontend**: EJS, GSAP, Chart.js, Lucide Icons
- **Styling**: Custom CSS (Vanilla)

## Getting Started

### Prerequisites
- Node.js (v16+)
- npm

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open [http://localhost:3000](http://localhost:3000)

## Docker
Build and run with Docker:
```bash
docker build -t smart-inventory .
docker run -p 3000:3000 smart-inventory
```
