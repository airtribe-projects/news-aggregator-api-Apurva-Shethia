[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=22841477&assignment_repo_type=AssignmentRepo)

# News Aggregator API

A RESTful API that aggregates news articles from an external source ([GNews](https://gnews.io/)) based on user-defined preferences. Users register, log in, and receive personalised news filtered by topics they care about. Includes article interaction tracking (read/favourites) and a background cache refresh cycle.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running the Server](#running-the-server)
- [API Documentation](#api-documentation)
  - [User Endpoints](#user-endpoints)
  - [News Endpoints](#news-endpoints)
- [Testing](#testing)

---

## Project Overview

| Feature | Detail |
|---|---|
| Authentication | JWT Bearer tokens (1-hour expiry) |
| Password storage | bcrypt-hashed |
| News source | GNews API (`/v4/search`) |
| Caching | Per-topic in-memory cache, TTL 15 minutes |
| Background refresh | Automatic cache refresh every 15 minutes |
| Article interactions | Mark articles as read or favourite; retrieve both lists |

---

## Tech Stack

- **Runtime:** Node.js >= 18
- **Framework:** Express 4
- **Auth:** `jsonwebtoken`, `bcrypt`
- **HTTP client:** `axios`
- **Config:** `dotenv`
- **Testing:** `tap`, `supertest`

---

## Installation

```bash
# Clone the repository
git clone <repo-url>
cd news-aggregator-api

# Install dependencies
npm install
```

---

## Environment Variables

Create a `.env` file in the project root:

```env
GNEWS_API=your_gnews_api_key_here
JWT_SECRET=your_jwt_secret_here        # optional, defaults to 'news_aggregator_secret'
```

> Get a free GNews API key at https://gnews.io/

---

## Running the Server

```bash
node app.js
```

Server listens on **http://localhost:3000**.

---

## API Documentation

### Authentication

Protected endpoints require an `Authorization` header:

```
Authorization: Bearer <token>
```

---

### User Endpoints

#### `POST /users/signup`

Register a new user.

**Request body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securepass123",
  "preferences": ["technology", "science"]
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | Yes | Non-empty |
| `email` | string | Yes | Valid email format |
| `password` | string | Yes | Minimum 8 characters |
| `preferences` | string[] | No | Array of non-empty strings |

**Response `200`:**
```json
{ "message": "User registered successfully" }
```

**Error responses:** `400` validation error, `409` user already exists.

---

#### `POST /users/login`

Authenticate and receive a JWT.

**Request body:**
```json
{
  "email": "jane@example.com",
  "password": "securepass123"
}
```

**Response `200`:**
```json
{ "token": "<jwt_token>" }
```

**Error responses:** `400` missing fields, `401` invalid credentials.

---

#### `GET /users/preferences` 🔒

Get the authenticated user's news preferences.

**Response `200`:**
```json
{ "preferences": ["technology", "science"] }
```

---

#### `PUT /users/preferences` 🔒

Update the authenticated user's news preferences.

**Request body:**
```json
{ "preferences": ["sports", "health"] }
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `preferences` | string[] | Yes | Array of non-empty strings |

**Response `200`:**
```json
{ "message": "Preferences updated", "preferences": ["sports", "health"] }
```

**Error responses:** `400` validation error.

---

### News Endpoints

All news endpoints require authentication (`Authorization: Bearer <token>`).

---

#### `GET /news` 🔒

Fetch articles matching the user's preferences. Results are served from cache (refreshed every 15 minutes), or fetched live from GNews on a cache miss.

**Response `200`:**
```json
{
  "news": [
    {
      "id": "<base64url-id>",
      "title": "Article title",
      "description": "Short description",
      "url": "https://...",
      "image": "https://...",
      "publishedAt": "2026-02-28T10:00:00Z",
      "source": { "name": "Source Name", "url": "https://..." },
      "topic": "technology"
    }
  ]
}
```

**Error responses:** `503` GNews API not configured, `502` external API error.

---

#### `GET /news/search/:keyword` 🔒

Search GNews for articles matching a keyword.

**Example:** `GET /news/search/artificial-intelligence`

**Response `200`:** Same shape as `GET /news`.

**Error responses:** `400` empty keyword.

---

#### `POST /news/:id/read` 🔒

Mark an article as read.

**Response `200`:**
```json
{ "message": "Article marked as read" }
```

**Error responses:** `404` article not found.

---

#### `POST /news/:id/favorite` 🔒

Mark an article as a favourite.

**Response `200`:**
```json
{ "message": "Article marked as favorite" }
```

**Error responses:** `404` article not found.

---

#### `GET /news/read` 🔒

Retrieve all articles the authenticated user has marked as read.

**Response `200`:**
```json
{ "news": [ /* article objects */ ] }
```

---

#### `GET /news/favorites` 🔒

Retrieve all articles the authenticated user has marked as favourite.

**Response `200`:**
```json
{ "news": [ /* article objects */ ] }
```

---

## Testing

Tests are written with [tap](https://node-tap.org/) and [supertest](https://github.com/ladjs/supertest).

```bash
npm test
```

> Requires Node.js >= 18. The `pretest` script enforces this automatically.

The test suite covers user registration, login, preference management, and news retrieval against the live Express app.
