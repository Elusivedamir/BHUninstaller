# Jetson Messenger Architecture Overview

The system is designed to run on NVIDIA Jetson edge devices.  It follows a
micro‑service‑like pattern, with a lightweight Node.js/Express backend
communicating over WebSocket to a React/TS front‑end.  Data is persisted
locally using SQLite, while optional cloud integrations (Stripe, OpenAI)
are accessed via secure HTTPS endpoints.

## Core Components

| Component | Responsibility | Tech Stack |
|-----------|----------------|------------|
| **API Server** | Authentication, routing, business logic | Node.js, Express, TypeScript |
| **WebSocket Hub** | Real‑time messaging, presence | Socket.io |
| **Persistence** | Message history, contact lists | SQLite, Knex.js |
| **UI** | Chat interface, settings | React, Tailwind CSS |
| **AI Service** | Prompting and inference | OpenAI API (via server proxy) |
| **Billing** | Subscription management | Stripe webhook integration |
| **Bulk Messaging** | Rate‑limited mass sends | BullMQ queue (Redis) |

## Data Flow

1. **Client** connects via WebSocket to the **API Server**.
2. The server authenticates the user and forwards messages to the
   **WebSocket Hub**.
3. Messages are persisted to **SQLite** and forwarded to other
   recipients.
4. The **AI Service** can intercept messages for suggestion or
   automated replies.
5. Bulk jobs are queued in **BullMQ** and processed with back‑off
   strategies to respect rate limits.

## Deployment

The application is containerised with a multi‑stage Dockerfile that
optimises for Jetson ARM64.  The resulting image is deployed via a
lightweight k3s cluster or a single‑node Docker compose for development.

## Security Considerations

* TLS termination on the edge device.
* OAuth2/OIDC for user authentication.
* Content Security Policy, XSS, CSRF mitigations.
* Regular dependency scanning (Bandit, CodeQL).
* Rate‑limiting on all endpoints.

This document serves as the reference for architects and developers.