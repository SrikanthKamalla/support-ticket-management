# 🎫 Support Ticket Management System

A full-stack **Mini Helpdesk System** that allows users to raise support tickets and administrators to manage and resolve them. Built with **Node.js**, **Express.js**, **MongoDB**, and **React.js**.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Database Design](#-database-design)
- [API Documentation](#-api-documentation)
- [Setup Instructions](#-setup-instructions)
- [Project Structure](#-project-structure)
- [Implementation Decisions](#-implementation-decisions)
- [Event System](#-event-system)
- [Security](#-security)
- [Docker Support](#-docker-support)

---

## ✨ Features

### User Features
- **Authentication**: Register and login with JWT-based secure authentication
- **Create Tickets**: Submit support tickets with title, description, category, and priority
- **View Tickets**: Browse personal tickets with search, filter, sort, and pagination
- **Edit/Delete Tickets**: Modify or remove tickets (when status allows)
- **Track Status**: Monitor ticket progress (Open → In Progress → Resolved → Closed)
- **Comments**: Add comments to tickets and view admin responses
- **Dashboard**: Personal statistics overview with recent tickets

### Admin Features
- **Admin Dashboard**: Statistics overview (total, open, in-progress, resolved, urgent tickets)
- **Manage All Tickets**: View, filter, sort, and search through all submitted tickets
- **Update Tickets**: Change ticket status and priority
- **Respond to Tickets**: Add comments/responses to any ticket
- **Activity Log**: View all system events with filtering
- **User Statistics**: Track total registered users

### Bonus Features
- ✅ Search and pagination
- ✅ Sorting and filtering
- ✅ Dashboard with ticket statistics
- ✅ Activity/event logging
- ✅ Frontend interface (React.js)
- ✅ Docker support
- ✅ Input validation and error handling
- ✅ Seed data for testing

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js, Express.js, JavaScript |
| **Database** | MongoDB with Mongoose ODM |
| **Frontend** | React.js 18 with Vite |
| **Authentication** | JWT (JSON Web Tokens) |
| **Password Hashing** | bcrypt.js (12 salt rounds) |
| **Validation** | express-validator |
| **HTTP Client** | Axios |
| **Routing** | React Router v6 |
| **Notifications** | react-hot-toast |
| **Icons** | react-icons (Feather Icons) |
| **Containerization** | Docker & Docker Compose |

---

## 🏗 Architecture

The application follows a **layered architecture** with clean separation of concerns:

```
┌─────────────────────────────────────────┐
│              React Frontend             │
│  (Components, Pages, Context, Services) │
└─────────────────┬───────────────────────┘
                  │ HTTP/REST API
┌─────────────────▼───────────────────────┐
│           Express.js Server             │
├─────────────────────────────────────────┤
│  Routes → Controllers → Models          │
│                                         │
│  Middleware: Auth, Validation, Errors    │
│                                         │
│  Event System: Emitter → Handlers       │
│              → Activity Logs            │
└─────────────────┬───────────────────────┘
                  │ Mongoose ODM
┌─────────────────▼───────────────────────┐
│              MongoDB                    │
│  Users, Tickets, Comments, ActivityLogs │
└─────────────────────────────────────────┘
```

**Key Architectural Patterns:**
- **MVC Pattern**: Routes → Controllers → Models
- **Middleware Pipeline**: Authentication → Authorization → Validation → Controller
- **Event-Driven Architecture**: Node.js EventEmitter for activity logging
- **RESTful API Design**: Resource-based endpoints with proper HTTP methods
- **Repository Pattern**: Mongoose models encapsulate data access

---

## 🗄 Database Design

### Entity Relationship Diagram

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│    Users     │     │   Tickets    │     │   Comments   │
├──────────────┤     ├──────────────┤     ├──────────────┤
│ _id          │◄──┐ │ _id          │◄──┐ │ _id          │
│ name         │   │ │ title        │   │ │ text         │
│ email (uniq) │   ├─│ user (ref)   │   ├─│ ticket (ref) │
│ password     │   │ │ assignedTo   │   │ │ user (ref)   │
│ role         │   │ │ description  │   │ │ createdAt    │
│ createdAt    │   │ │ category     │   │ │ updatedAt    │
│ updatedAt    │   │ │ priority     │   │ └──────────────┘
└──────────────┘   │ │ status       │   │
                   │ │ createdAt    │   │ ┌──────────────┐
                   │ │ updatedAt    │   │ │ ActivityLogs │
                   │ └──────────────┘   │ ├──────────────┤
                   │                    │ │ _id          │
                   │                    │ │ eventType    │
                   │                    ├─│ ticket (ref) │
                   └────────────────────┤ │ user (ref)   │
                                        │ │ message      │
                                        │ │ details      │
                                        │ │ createdAt    │
                                        │ └──────────────┘
```

### Collections

#### Users
| Field | Type | Constraints |
|-------|------|-------------|
| name | String | Required, max 50 chars |
| email | String | Required, unique, valid email |
| password | String | Required, min 6 chars, hashed (bcrypt) |
| role | String | Enum: `user`, `admin` (default: `user`) |

#### Tickets
| Field | Type | Constraints |
|-------|------|-------------|
| title | String | Required, max 100 chars |
| description | String | Required, max 2000 chars |
| category | String | Enum: `bug`, `feature`, `support`, `inquiry`, `other` |
| priority | String | Enum: `low`, `medium`, `high`, `urgent` |
| status | String | Enum: `open`, `in-progress`, `resolved`, `closed` |
| user | ObjectId | Reference to Users (required) |
| assignedTo | ObjectId | Reference to Users (nullable) |

#### Comments
| Field | Type | Constraints |
|-------|------|-------------|
| text | String | Required, max 1000 chars |
| ticket | ObjectId | Reference to Tickets (required) |
| user | ObjectId | Reference to Users (required) |

#### ActivityLogs
| Field | Type | Constraints |
|-------|------|-------------|
| eventType | String | Enum of event types |
| ticket | ObjectId | Reference to Tickets (nullable) |
| user | ObjectId | Reference to Users (required) |
| message | String | Human-readable event description |
| details | Mixed | Event-specific metadata |

### Indexes
- `Tickets`: Compound index on `{status, priority}`, index on `{user, createdAt}`
- `Comments`: Index on `{ticket, createdAt}`
- `ActivityLogs`: Indexes on `{ticket, createdAt}`, `{user, createdAt}`, `{eventType}`

---

## 📡 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register a new user | No |
| POST | `/auth/login` | Login user | No |
| GET | `/auth/me` | Get current user profile | Yes |

#### POST /auth/register
```json
// Request
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}

// Response (201)
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    }
  }
}
```

#### POST /auth/login
```json
// Request
{
  "email": "john@example.com",
  "password": "password123"
}

// Response (200)
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": "...", "name": "John Doe", "email": "john@example.com", "role": "user" }
  }
}
```

### Ticket Endpoints (User)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/tickets` | Create a ticket | User |
| GET | `/tickets` | Get user's tickets | User |
| GET | `/tickets/:id` | Get ticket details | User |
| PUT | `/tickets/:id` | Update ticket | Owner |
| DELETE | `/tickets/:id` | Delete ticket | Owner |

#### Query Parameters for GET /tickets
| Param | Type | Description |
|-------|------|-------------|
| page | Number | Page number (default: 1) |
| limit | Number | Items per page (default: 10, max: 100) |
| status | String | Filter by status |
| priority | String | Filter by priority |
| category | String | Filter by category |
| search | String | Search in title/description |
| sortBy | String | Sort field |
| order | String | Sort order: `asc` or `desc` |

#### POST /tickets
```json
// Request
{
  "title": "Login page issue",
  "description": "Cannot login with correct credentials",
  "category": "bug",
  "priority": "high"
}

// Response (201)
{
  "success": true,
  "message": "Ticket created successfully",
  "data": { ... }
}
```

### Comment Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/tickets/:ticketId/comments` | Add comment | User/Admin |
| GET | `/tickets/:ticketId/comments` | Get comments | User/Admin |
| DELETE | `/tickets/:ticketId/comments/:commentId` | Delete comment | Owner/Admin |

### Admin Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/admin/dashboard` | Get dashboard stats | Admin |
| GET | `/admin/tickets` | Get all tickets | Admin |
| GET | `/admin/tickets/:id` | Get ticket details | Admin |
| PUT | `/admin/tickets/:id` | Update status/priority | Admin |
| GET | `/admin/activity` | Get activity logs | Admin |

#### PUT /admin/tickets/:id
```json
// Request
{
  "status": "in-progress",
  "priority": "high"
}
```

### Error Response Format
```json
{
  "success": false,
  "message": "Error description"
}
```

### Authentication
Include the JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🚀 Setup Instructions

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** (local installation or MongoDB Atlas)
- **npm** or **yarn**

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/support-ticket-system.git
cd support-ticket-system
```

### 2. Install Dependencies
```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Configure Environment
```bash
# In the server directory, create .env file
cp .env.example .env

# Update the values:
# PORT=5000
# MONGODB_URI=mongodb://localhost:27017/support-ticket-db
# JWT_SECRET=your_secure_secret_key
# JWT_EXPIRE=7d
```

### 4. Seed the Database (Optional)
```bash
cd server
npm run seed
```
This creates test accounts:
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@helpdesk.com | admin123 |
| User | john@example.com | password123 |
| User | jane@example.com | password123 |

### 5. Run the Application
```bash
# Start backend (from server/)
npm run dev

# Start frontend (from client/)
npm run dev
```

The API runs on `http://localhost:5000` and the frontend on `http://localhost:3000`.

### Docker Setup
```bash
docker-compose up --build
```
Access the application at `http://localhost:5000`.

---

## 📁 Project Structure

```
support-ticket-system/
├── server/                      # Backend
│   ├── config/
│   │   └── db.js               # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js   # Auth logic
│   │   ├── ticketController.js # Ticket CRUD
│   │   ├── commentController.js# Comment operations
│   │   └── adminController.js  # Admin operations
│   ├── events/
│   │   ├── eventEmitter.js     # Event emitter setup
│   │   └── eventHandlers.js    # Event listeners & logging
│   ├── middleware/
│   │   ├── auth.js             # JWT auth & role authorization
│   │   ├── errorHandler.js     # Global error handler
│   │   └── validate.js         # Input validation rules
│   ├── models/
│   │   ├── User.js             # User schema
│   │   ├── Ticket.js           # Ticket schema
│   │   ├── Comment.js          # Comment schema
│   │   └── ActivityLog.js      # Activity log schema
│   ├── routes/
│   │   ├── authRoutes.js       # Auth endpoints
│   │   ├── ticketRoutes.js     # Ticket & comment endpoints
│   │   └── adminRoutes.js      # Admin endpoints
│   ├── utils/
│   │   └── apiResponse.js      # Standardized API responses
│   ├── server.js               # Express app entry point
│   ├── seed.js                 # Database seeder
│   └── .env.example            # Environment template
├── client/                      # Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx      # Navigation bar
│   │   │   └── PrivateRoute.jsx# Auth route guard
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.jsx       # Login page
│   │   │   ├── Register.jsx    # Registration page
│   │   │   ├── Dashboard.jsx   # User dashboard
│   │   │   ├── CreateTicket.jsx# Create ticket form
│   │   │   ├── MyTickets.jsx   # User's ticket list
│   │   │   ├── TicketDetail.jsx# Ticket detail view
│   │   │   ├── AdminDashboard.jsx   # Admin stats
│   │   │   ├── AdminTickets.jsx     # All tickets (admin)
│   │   │   ├── AdminTicketDetail.jsx# Ticket mgmt (admin)
│   │   │   └── ActivityLog.jsx      # Activity log view
│   │   ├── services/
│   │   │   └── api.js          # Axios instance
│   │   ├── App.jsx             # Routes & layout
│   │   ├── main.jsx            # React entry point
│   │   └── index.css           # Global styles
│   ├── index.html              # HTML template
│   └── vite.config.js          # Vite configuration
├── Dockerfile                   # Docker build
├── docker-compose.yml           # Docker orchestration
├── .gitignore
└── README.md
```

---

## 🎯 Implementation Decisions

### 1. **JWT Authentication**
- Tokens include user ID and role for quick authorization checks
- 7-day expiry balances security with user convenience
- bcrypt with 12 salt rounds for password hashing
- Passwords excluded from queries by default (`select: false`)

### 2. **Role-Based Access Control**
- Two roles: `user` and `admin`
- Middleware-based authorization using `authorize()` function
- Admin routes grouped under `/api/admin` with role guard
- Users can only access their own tickets; admins can access all

### 3. **Event-Driven Activity Logging**
- Node.js EventEmitter for decoupled event handling
- Events fired from controllers, handled asynchronously
- Activity logs stored in MongoDB for audit trail
- 9 event types covering all major actions

### 4. **API Design**
- RESTful endpoints with consistent response format
- Pagination with configurable limit (default 10, max 100)
- Search across title and description fields
- Multi-field sorting and filtering
- Proper HTTP status codes (200, 201, 400, 401, 403, 404, 500)

### 5. **Input Validation**
- express-validator for request validation
- Validation rules defined in middleware layer
- Descriptive error messages returned to client
- Both client-side and server-side validation

### 6. **Frontend Architecture**
- React Context API for auth state management
- Axios interceptors for automatic token attachment
- Protected routes with role-based access
- Responsive design with CSS custom properties

---

## 🔔 Event System

The application implements an event-driven architecture using Node.js `EventEmitter`:

| Event | Trigger | Action |
|-------|---------|--------|
| `TICKET_CREATED` | New ticket submitted | Log activity |
| `TICKET_UPDATED` | Ticket details modified | Log changes |
| `TICKET_DELETED` | Ticket removed | Log deletion |
| `STATUS_CHANGED` | Admin changes status | Log + auto-resolve detection |
| `PRIORITY_CHANGED` | Admin changes priority | Log priority change |
| `COMMENT_ADDED` | Comment posted | Log comment activity |
| `TICKET_RESOLVED` | Status set to resolved | Log resolution |
| `TICKET_ASSIGNED` | Ticket assigned to admin | Log assignment |
| `USER_REGISTERED` | New user registers | Log registration |

All events are handled asynchronously and create entries in the `ActivityLog` collection, viewable by admins through the Activity Log page.

---

## 🔒 Security

- **Password Hashing**: bcrypt with 12 salt rounds
- **JWT Authentication**: Secure token-based auth with expiry
- **Role Authorization**: Middleware-enforced access control
- **Input Validation**: Server-side validation on all endpoints
- **CORS**: Configured for cross-origin requests
- **Helmet-ready**: Can add `helmet` middleware for HTTP headers
- **No SQL Injection**: Mongoose parameterized queries
- **Password Protection**: Passwords excluded from API responses

---

## 🐳 Docker Support

```bash
# Build and start all services
docker-compose up --build

# Run in detached mode
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f server
```

---

## 📝 License

MIT License

---

## 👤 Author

Built as a technical assessment for Full Stack Developer position.
