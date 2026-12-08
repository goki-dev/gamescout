# GameScout

GameScout is a web application that helps users monitor Steam game prices and determine whether a current sale is worth buying.

The application tracks wishlist games, compares historical pricing, and provides insights such as:

- All-time lowest price
- Lowest price in the last 6 months
- Lowest price in the last 12 months
- Buy recommendations
- Steam store links

---

## Tech Stack

### Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- TanStack Query

### Backend

- ASP.NET Core 10 Web API
- Entity Framework Core
- PostgreSQL

---

## Architecture

Layered Architecture

Controller
→ Service
→ Repository
→ PostgreSQL

---

## Features

### Version 1

- Steam game search
- Wishlist management
- Drag-and-drop ordering
- Current pricing
- Discount information
- Historical price insights

### Version 2

- Steam Login
- Multiple wishlists
- Email notifications
- Discord notifications
- Price history charts
- Buy score
- Dashboard

---

## Getting Started

### Clone

git clone https://github.com/goki-dev/GameScout.git

### Run API

dotnet restore

dotnet build

dotnet run --project GameScout.Api

---

## Project Status

🚧 In Development