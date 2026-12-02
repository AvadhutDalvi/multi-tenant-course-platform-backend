# 🚀 Project Context
## Multi-Tenant SaaS Course Platform
### *Shopify for Educators*

> A scalable platform that enables independent educators to create, manage, and monetize online courses without building their own technical infrastructure.

---

## 1. Problem Statement

### The Core Problem

Small and independent educators face significant barriers when trying to monetize their knowledge online.

| Challenge | Description |
|---|---|
| Infrastructure | Building and maintaining a website is expensive and time-consuming |
| Payments | Payment integration requires technical expertise |
| Student Management | Managing enrollments and student information is difficult |
| Learning Progress | Tracking lecture completion requires backend logic |
| Content Hosting | Hosting videos and structured course content needs engineering |
| Security | Authentication and authorization are difficult to implement correctly |

**Result:** Many educators struggle to monetize their knowledge efficiently because they lack the necessary technical infrastructure.

---

## 2. Our Solution

We are building a **Multi-Tenant SaaS Course Platform** — similar to Shopify, but designed specifically for educators.

Educators can use our platform to:

- Register and create an educator account
- Create and publish courses
- Upload and manage lectures
- Set course pricing
- Manage enrolled students
- Monitor student learning progress

The platform handles the underlying technical infrastructure, including:

- Authentication and authorization
- Course and lecture management
- Payment and enrollment logic
- Student progress tracking
- Role-based access control
- Data storage and retrieval

### Our Vision

Make it easier for educators to focus on teaching while the platform handles the technology.

---

## 3. System Overview

**Application Type:** Multi-Tenant SaaS  
**Architecture:** Shared application and database with logical tenant isolation

Multiple educators use the same infrastructure, while each educator owns and manages their own courses.

```text
                 ┌─────────────────────────┐
                 │     SaaS Platform      │
                 └────────────┬────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          │                   │                   │
    ┌─────▼─────┐       ┌─────▼─────┐       ┌─────▼─────┐
    │ Educator A│       │ Educator B│       │ Educator C│
    │  Courses  │       │  Courses  │       │  Courses  │
    └───────────┘       └───────────┘       └───────────┘
          │                   │                   │
          └───────────────────┼───────────────────┘
                              │
                  Shared Backend & Database
```

### Multi-Tenant Principles

- Multiple educators share one backend and database.
- Each course belongs to one educator.
- Students can enroll in courses offered by different educators.
- Data isolation is enforced through ownership and relationship checks.
- Users access features according to their assigned roles.

---

## 4. User Roles & Access Control

The platform follows **Role-Based Access Control (RBAC)**.

| Role | Responsibilities |
|---|---|
| Student | Browse courses, purchase courses, access lectures, track progress |
| Educator | Create courses, manage lectures, view enrolled students |
| Admin | Manage and oversee the platform |

### Security Mechanisms

- JWT-based authentication
- Role-based middleware
- Protected API routes
- Ownership validation for educator resources

---

## 5. Technology Stack

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcrypt | Password hashing |
| Middleware | Authentication and authorization |

### Frontend

| Technology | Purpose |
|---|---|
| React | UI development |
| Vite | Development and build tooling |
| React Router | Client-side routing |
| Axios | API communication |
| Tailwind CSS | Styling and responsive UI |
| Context API | Authentication state management |

---

## 6. Database Design

The application uses separate collections for users, courses, lectures, purchases, and learning progress.

### 6.1 User Schema

```javascript
{
  name: String,
  email: String,
  password: String,
  role: String, // student | educator | admin
  createdAt: Date
}
```

**Purpose:** Maintain a unified user collection while using roles to determine access and behavior.

### 6.2 Course Schema

```javascript
{
  title: String,
  description: String,
  price: Number,
  imageURL: String,
  educator: ObjectId, // ref: users
  createdAt: Date
}
```

**Design decision:** Each course belongs to one educator through an ObjectId reference.

Lectures are stored separately rather than embedded inside the Course document.

### 6.3 Lecture Schema

```javascript
{
  title: String,
  videoUrl: String,
  course: ObjectId // ref: courses
}
```

**Why a separate collection?**

- Supports a large number of lectures
- Avoids unnecessary document growth
- Enables efficient lecture queries
- Keeps course and lecture responsibilities separate

### 6.4 Purchase Schema

```javascript
{
  student: ObjectId, // ref: users
  course: ObjectId,  // ref: courses
  createdAt: Date
}
```

**Purpose:** Represents a student's enrollment in a course.

**Business rule:** One purchase per student per course.

### 6.5 Progress Schema

```javascript
{
  student: ObjectId,
  course: ObjectId,
  completedLectures: [ObjectId],
  percentage: Number
}
```

**Purpose:** Track learning progress for each student and course.

Key design principles:

- Created after successful purchase
- Stores completed lecture IDs
- Stores the calculated completion percentage
- Updated when a student marks a lecture as complete

---

## 7. Backend Architecture

```text
backend/
│
├── models/
│   ├── User
│   ├── Course
│   ├── Lecture
│   ├── Purchase
│   └── Progress
│
├── routes/
│   ├── auth
│   ├── course
│   ├── lecture
│   ├── purchase
│   └── progress
│
├── middleware/
│   ├── authentication
│   └── authorization
│
├── utils/
├── config/
└── index.js
```

### Authentication Flow

```text
User Login
    │
    ▼
Verify Credentials
    │
    ▼
Generate JWT
(id + role)
    │
    ▼
Send Token to Frontend
    │
    ▼
Axios Interceptor
Attaches Authorization Header
    │
    ▼
Backend Middleware
Verifies JWT
    │
    ▼
Role & Ownership Checks
    │
    ▼
Protected API Access
```

The frontend stores the token in `localStorage` and attaches it to API requests using an Axios interceptor.

---

## 8. Student Workflow

```text
Login
  │
  ▼
Browse Courses
  │
  ▼
Purchase Course
  │
  ▼
Create Enrollment
  │
  ▼
Create Progress Record
  │
  ▼
Access Enrolled Course
  │
  ▼
Watch Lectures
  │
  ▼
Mark Lecture Complete
  │
  ▼
Recalculate Progress
  │
  ▼
Update Progress Bar
```

### Student Capabilities

- View enrolled courses
- Access course lectures
- Mark lectures as completed
- Track course completion percentage

---

## 9. Educator Workflow

```text
Educator Login
      │
      ▼
Educator Dashboard
      │
      ▼
Create Course
      │
      ▼
Manage Course
      │
      ▼
Add & Manage Lectures
      │
      ▼
View Course Content
      │
      ▼
Manage Students
```

### Educator Capabilities

- Create courses
- Fetch their own courses
- Add lectures to courses
- Manage course content

---

## 10. Frontend Architecture

```text
frontend/
│
├── pages/
│   ├── student/
│   └── educator/
│
├── layouts/
├── routes/
├── context/
├── services/
└── components/
```

### 10.1 Authentication Context

The `AuthContext` uses three states:

| State | Meaning |
|---|---|
| `undefined` | Authentication is loading |
| `null` | User is not logged in |
| `object` | User is authenticated |

This prevents redirect issues while authentication is being initialized.

### 10.2 Protected Route Logic

```text
Authentication Loading?
        │
        ├── Yes → Show Loading Spinner
        │
        └── No
             │
             ▼
       User Logged In?
             │
       ┌─────┴─────┐
       │           │
      No          Yes
       │           │
       ▼           ▼
 Redirect      Render Protected
 to Login          Page
```

### 10.3 Axios Interceptor

The interceptor automatically attaches the JWT to outgoing requests.

```http
Authorization: Bearer <token>
```

This avoids manually adding the token to every API call.

---

## 11. Current Project Status

### Backend — Completed

- [x] User signup
- [x] User login
- [x] JWT authentication
- [x] Role-based middleware
- [x] Course creation
- [x] Lecture creation
- [x] Purchase logic
- [x] Enrollment logic
- [x] Progress tracking
- [x] Fetch enrolled courses
- [x] Fetch educator courses

### Frontend — Completed

- [x] Login page
- [x] Registration page
- [x] Protected dashboard
- [x] Role-based sidebar
- [x] Student enrolled courses page
- [x] Course learning page
- [x] Progress bar
- [x] Mark lecture as complete
- [x] Educator My Courses page
- [x] Create course UI

---

## 12. Important Design Decisions

### Why Separate Lecture Collection?

| Advantages | Trade-offs |
|---|---|
| Scalable lecture storage | Requires additional queries |
| Avoids large embedded arrays | More relationship handling |
| Efficient lecture queries | Slightly more complex data retrieval |
| Cleaner separation of concerns | — |

**Decision:** Scalability and maintainability are prioritized over convenience.

### Why Separate Progress Collection?

- Progress belongs to an individual student and course.
- Enables independent progress updates.
- Keeps learning state separate from course content.
- Simplifies progress retrieval and state management.

### Why Not Store Courses in an Educator Array?

Storing all course IDs inside an educator document can become difficult to manage as the number of courses grows.

Instead, courses reference their educator directly:

```javascript
educator: ObjectId
```

This allows courses to be queried by educator and avoids maintaining a large course array in the User document.

---

## 13. Business Model

The platform follows a **Platform-as-a-Service (PaaS)** model for educators.

### Potential Revenue Streams

| Revenue Model | Description |
|---|---|
| Commission | Platform earns a percentage of each course sale |
| Subscription | Educators pay a monthly or annual fee |
| Premium Analytics | Advanced insights for educators |
| AI Recommendations | Personalized course discovery and recommendations |

---

## 14. Development Roadmap

### Phase 2 — Course Management

- [ ] Manage Course page
- [ ] Add Lecture UI
- [ ] Lecture listing UI
- [ ] Delete lecture
- [ ] Edit lecture
- [ ] Educator analytics

### Phase 3 — Platform Expansion

- [ ] Course search and filtering
- [ ] Ratings and reviews
- [ ] Course preview page
- [ ] Stripe payment integration
- [ ] Video streaming integration
- [ ] Cloud storage integration

### Phase 4 — Intelligent Learning

- [ ] AI-powered features
- [ ] Personalized recommendations
- [ ] Course completion certificates

---

## 15. Architecture Goals

The platform is designed around the following principles:

- **Separation of Concerns** — Keep models, routes, middleware, and UI responsibilities distinct.
- **Scalability** — Support multiple educators and growing course content.
- **Multi-Tenant Safety** — Ensure educators can access only their own resources.
- **Secure Authentication** — Use stateless JWT authentication and role-based authorization.
- **Maintainability** — Follow a clean and professional project structure.
- **Reliable Learning State** — Maintain accurate enrollment and progress information.

---

## 16. Current Development Focus

### Educator Dashboard → Course Management

The current development focus is improving the educator's course management experience.

```text
Educator Dashboard
       │
       ▼
Manage Course
       │
       ▼
Add Lecture UI
       │
       ▼
Lecture Listing UI
       │
       ▼
Edit / Delete Lecture
```

The immediate goal is to make course and lecture management intuitive, responsive, and easy for educators to use.

---

## Final Summary

This project is more than a basic CRUD application.

It demonstrates:

- Multi-tenant SaaS architecture
- Role-based full-stack application design
- Secure authentication lifecycle
- Relational data modeling with MongoDB references
- Course enrollment and purchase workflows
- Student learning progress tracking
- A foundation for a scalable education platform

**The long-term vision:** Provide educators with a simple, reliable platform to create and monetize online learning experiences — without needing to build and maintain their own technology.
