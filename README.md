# FlowPilot – Enterprise Workflow Automation

[![CI](https://github.com/Disha27-12/flowpilot-workflow-automation/actions/workflows/ci.yml/badge.svg)](https://github.com/Disha27-12/flowpilot-workflow-automation/actions/workflows/ci.yml)

A full-stack workflow management application designed to streamline employee requests, multi-level approvals, and audit tracking through a modern analytics dashboard.

## Features

- Role-based access for employees, managers, and administrators
- JWT authentication and password hashing
- Automated request categorization
- Multi-level approval and rejection workflows
- Interactive analytics dashboard
- Request search and status filtering
- Category-based filtering
- Timestamped audit history
- REST API with Swagger documentation
- Docker-based development environment
- Automated backend testing
- Responsive user interface

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | React, TypeScript, Vite |
| Database | PostgreSQL, SQLAlchemy |
| Authentication | JWT, OAuth2 |
| Visualization | Recharts |
| UI Icons | Lucide React |
| Testing | Pytest |
| Containerization | Docker, Docker Compose |
| CI Configuration | GitHub Actions |
| API Documentation | Swagger UI, OpenAPI |

## Approval Workflow

Employee submits request → Manager reviews request → Administrator provides final approval → Decision recorded in audit history.

Requests can also be rejected during the approval process.

## Application Screenshots

### Dashboard

![Dashboard](screenshots/dashboard.png)

### All Requests

![All Requests](screenshots/all-requests.png)

### New Request

![New Request](screenshots/new-request.png)

### Manager Approval

![Manager Approval](screenshots/manager-approval.png)

### Administrator Approval

![Admin Approval](screenshots/admin-approval.png)

### Audit History

![Audit History](screenshots/audit-history.png)

### Swagger API Documentation

![API Documentation](screenshots/api-documentation.png)

### Automated Tests

![Automated Tests](screenshots/automated-tests.png)

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /register | Register employee |
| POST | /token | Authenticate user |
| GET | /me | Retrieve current user |
| GET | /requests | Retrieve requests |
| POST | /requests | Submit request |
| POST | /requests/{rid}/decision | Approve or reject request |
| GET | /requests/{rid}/audit | Retrieve audit history |

## Getting Started

### Prerequisites

- Docker Desktop
- Node.js and npm
- Git

### Backend Setup

Copy the environment configuration:

```bash
cp .env.example .env
```

Configure the environment variables with secure local credentials.

Start the backend and database:

```bash
docker compose up -d --build
```

Create manager and administrator accounts:

```bash
docker compose exec api python seed.py
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### Local Access

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Swagger Documentation: http://localhost:8000/docs

## Automated Testing

```bash
docker compose exec api python -m pytest -v
```

Latest local test results:

- Classification test: PASSED
- Workflow test: PASSED
- Total: 2 passed, 0 failed
- One dependency deprecation warning

## Project Purpose

This portfolio project demonstrates practical full-stack development, REST API design, authentication, database integration, workflow automation, data visualization, and software testing.

## Limitations

This application is a local development and portfolio demonstration. Additional security review, testing, and deployment configuration would be required before production use.

## Author

Disha Patel

GitHub: https://github.com/Disha27-12

### Continuous Integration

Automated testing and build validation using GitHub Actions.

![CI Pipeline](screenshots/ci-pipeline.png)