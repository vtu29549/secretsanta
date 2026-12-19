# Architecture — Secret Santa, Sorted

## Overview

Secret Santa, Sorted is a serverless AWS web application.

- **Frontend (AWS Amplify hosting):** React + Vite SPA.
- **Auth (Amazon Cognito):** User Pool for registration/login; JWT ID token used for API auth.
- **API (Amazon API Gateway HTTP API):** Routes requests to Lambda; JWT authorizer validates Cognito tokens.
- **Backend (AWS Lambda):** Node.js 20 handler containing business logic (groups, participants, restrictions, wishlists, draw, dropout reassignment).
- **Database (Amazon DynamoDB):** Single-table design storing groups, participants, wishlists, restrictions, assignments, memberships, invite lookups.

## Diagram

See [architecture.svg](./architecture.svg).

## Request flow

1. User opens the Amplify-hosted frontend.
2. User signs up/logs in via Cognito (Amplify Auth SDK).
3. Frontend calls API Gateway with `Authorization: Bearer <Cognito ID token>`.
4. API Gateway JWT authorizer verifies token issuer/audience.
5. Lambda reads the verified user identity from `requestContext.authorizer.jwt.claims`.
6. Lambda performs authorized business logic and reads/writes DynamoDB.
7. Lambda returns only permitted data (no full assignment list, no other users' wishlists).

## Key security boundaries

- Cognito is the source of identity.
- API Gateway enforces JWT validation before Lambda runs.
- Lambda enforces group membership and organiser-role checks.
- Assignment/wishlist access is scoped to the authenticated user.

## Deployment

- `infra/template.yaml` (AWS SAM) provisions Cognito, DynamoDB, HTTP API, Lambda, permissions, and routes.
- `amplify.yml` builds the Vite frontend for Amplify Hosting.
