# Event Ticket Booking System

A full-stack Event Ticket Booking System developed as a Test-Driven Development (TDD) project. The application allows users to explore upcoming events, book tickets and manage their bookings. Administrators can also create and manage events through a separate set of protected features.

The project focuses on building a functional application with proper authentication, input validation, reliable booking operations and a clear separation between the frontend and backend.

## Tech Stack

| Area | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express 5 |
| Database | SQLite with better-sqlite3 |
| Authentication | JWT and bcrypt |
| Validation | Zod |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4 |
| Backend Testing | Vitest, Supertest |
| Frontend Testing | Vitest, React Testing Library |

## Features

### User Features

- Register and log in to an account.
- Browse upcoming events.
- Search and filter events based on available attributes.
- Book one or more tickets, depending on seat availability.
- View personal booking history.
- Cancel eligible bookings before the event starts.

### Administrator Features

- Create new events.
- Update existing event details.
- Delete events.
- Add seats to existing events.
- Access administrative features through role-based authorization.

### Booking and Event Rules

The application includes validation and business rules to ensure that bookings are handled correctly.

- Every event must have a unique event code.
- Ticket quantities must be whole numbers greater than zero.
- Users cannot book more tickets than the available seats.
- Events that have already started cannot be booked.
- Each successful booking stores the user, event, ticket quantity, total price at the time of booking, booking timestamp and booking status.
- Only the user who made a booking can cancel it.
- Cancellation is allowed only before the event starts.
- Once a booking is cancelled, its status is updated and the seats are returned to the event.
- A booking cannot be cancelled more than once.
- Booking and cancellation operations use database transactions to keep booking records and seat availability consistent.

## Project Structure

The project is organised into separate backend and frontend folders.

```text
.
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   └── tests/
│
├── docs/
│   └── screenshots/
│
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── tests/
│       ├── types/
│       └── utils/
│
└── package.json
```

The backend follows a layered structure, with separate responsibilities for routes, controllers, services and repositories. This makes the code easier to organise, test and maintain.

The frontend uses reusable React components, shared context, API utilities and separate pages for different parts of the application.

## Getting Started

### Prerequisites

Before running the project, make sure you have installed:

- Node.js (a current LTS version is recommended).
- npm.

### 1. Install Dependencies

Open a terminal in the project root and run:

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure the Backend

Create a `.env` file inside the `backend` folder using the example configuration:

```bash
cp backend/.env.example backend/.env
```

On Windows Command Prompt, use:

```cmd
copy backend\.env.example backend\.env
```

Open `backend/.env` and review the configuration:

```env
PORT=4000
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
DATABASE_PATH=./data/database.sqlite
ADMIN_EMAIL=admin@eventhub.com
ADMIN_PASSWORD=replace-with-a-strong-local-admin-password
ADMIN_NAME=EventHub Admin
```

The values in `.env.example` are intended for local development. Change the JWT secret and administrator password before using the application outside your local environment.

Do not commit your `.env` file or share actual credentials.

The backend creates the SQLite database at the configured location and initializes the required tables. It also ensures that the configured administrator account exists.

If the events table is empty, sample upcoming events are added so that the application can be explored without manually creating events first.

### 3. Start the Backend

From the project root, run:

```bash
npm run dev:backend
```

The backend runs at:

```text
http://localhost:4000
```

### 4. Start the Frontend

Open a second terminal in the project root and run:

```bash
npm run dev:frontend
```

Open the application in your browser:

```text
http://localhost:5173
```

During development, the Vite server proxies requests beginning with `/api` to the backend running on port 4000.

## Running Tests

Automated tests are included for both the backend and frontend.

To run all tests:

```bash
npm test
```

To run only backend tests:

```bash
npm run test:backend
```

To run only frontend tests:

```bash
npm run test:frontend
```

To generate backend test coverage:

```bash
npm --prefix backend run test:coverage
```

To build both applications:

```bash
npm run build
```

The backend tests use Vitest and Supertest to check API behaviour, authentication, authorization, validation and booking operations.

The frontend tests use Vitest and React Testing Library to check component behaviour and user interactions.

## API Overview

All API endpoints are available under `/api`.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | Public |
| POST | `/api/auth/login` | Log in | Public |
| POST | `/api/events` | Create an event | Admin |
| GET | `/api/events` | List upcoming events | Authenticated |
| GET | `/api/events/search` | Search and filter events | Authenticated |
| PUT | `/api/events/:id` | Update an event | Admin |
| DELETE | `/api/events/:id` | Delete an event | Admin |
| POST | `/api/events/:id/book` | Book tickets | Authenticated |
| POST | `/api/events/:id/add-seats` | Add seats to an event | Admin |
| GET | `/api/bookings/me` | View personal bookings | Authenticated |
| POST | `/api/bookings/:id/cancel` | Cancel a booking | Booking owner |

Protected endpoints require the JWT returned after a successful login. Request validation and authorization are handled by the backend.

## Screenshots

The following screenshots show the main sections of the application.

### Login

![Login](docs/screenshots/01-login.png)

### Events Dashboard

![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### Book Tickets

![Book Tickets](docs/screenshots/03-book-modal.png)

### My Bookings

![My Bookings](docs/screenshots/04-my-bookings.png)

### Admin Studio

![Admin Studio](docs/screenshots/05-admin-studio.png)

## Test Coverage

The backend coverage report available during development showed the following results:

| Metric | Coverage |
|---|---:|
| Statements | 93.13% |
| Lines | 93.13% |
| Functions | 98.86% |
| Branches | 84.51% |

These figures are from an existing coverage report and may not reflect the latest changes to the test suite. A fresh report can be generated using:

```bash
npm --prefix backend run test:coverage
```

## Test-Driven Development

The project was developed following the Red-Green-Refactor approach.

The process involved writing tests for expected behaviour, running them to identify failures, implementing the required functionality and then refactoring the code while keeping the tests passing.

The Git history includes separate test and implementation commits for authentication, event management and booking functionality, followed by refactoring and frontend testing and implementation.

Using this approach helped me focus on the expected behaviour of each feature and catch issues during development rather than relying only on manual testing.

## AI Tools and Assistance

AI tools were used during different stages of the project as development and learning assistants. They helped with implementation tasks, understanding requirements and reviewing different parts of the application.

### Google Antigravity

Google Antigravity was used as a coding assistant during the development of the application. It helped with implementation work across the project, including working with existing files and developing functionality based on the project requirements.

The generated code was treated as a starting point rather than something to accept without checking. Implementation decisions and changes were reviewed, and the application was tested to verify the expected behaviour.

The original Antigravity conversation history was not available in the project files used during documentation. Therefore, I have not recreated or presented any conversations as original records.

### ChatGPT

ChatGPT was used mainly for planning, understanding technical concepts and reviewing the development process.

Some of the ways it helped during the project were:

- Breaking down the assessment requirements into smaller development tasks.
- Discussing the backend architecture and the responsibilities of different layers.
- Preparing prompts and instructions for implementation work in Antigravity.
- Understanding authentication, validation, API behaviour and booking rules.
- Reviewing code snippets and discussing possible edge cases.
- Understanding TypeScript errors and interpreting test results and coverage reports.
- Reviewing the backend implementation before moving on to frontend development.
- Improving the project documentation and README.

It was also useful for discussing the reasoning behind implementation choices and identifying areas that needed further verification.

The suggestions provided by ChatGPT were considered alongside the existing code and project requirements. Changes were not treated as complete simply because they were suggested by an AI tool. Testing and verification were still necessary.

### ChatGPT Conversation References

The following conversations contain discussions related to the planning, implementation and review of this project:

https://chatgpt.com/share/6b1e40a4-7794-83e8-8342-5176f0c310bf
https://chatgpt.com/share/6b1e40b8-8fe8-83e8-a1bd-8292649efee0



### Personal Learning and Reflection

Working on this project helped me understand how the different parts of a full-stack application work together.

One of the areas that required particular attention was the booking process. Creating a booking record is only one part of the process. The application also needs to check seat availability, prevent invalid bookings, preserve the original booking price and handle cancellations without affecting the consistency of the database.

I also gained practical experience with authentication, role-based access, database transactions, API development, automated testing and integrating a React frontend with a backend.

Using AI tools helped me work through unfamiliar areas and organise the development process. At the same time, reviewing the code, understanding the implementation and checking the results through tests were important parts of completing the project.

Overall, this project gave me an opportunity to apply concepts from both backend and frontend development while understanding the importance of testing and maintaining reliable application behaviour.