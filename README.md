# Guestify

Guestify is a full-stack wedding planning, guest RSVP tracking, and vendor-matching platform built with React, FastAPI, and Supabase.

## Prerequisites

- Docker and Docker Compose
- A Supabase project (URL, anon/service keys, and database credentials)
- SMTP credentials (if enabling registration/welcome emails)

## Environment Variables

Copy `.env.example` (or create a `.env` file locally; `.env` is ignored by Git) and configure the required backend and frontend environment variables before starting the services.

## Running the Project Locally

Build and start the services using Docker Compose:

```bash
docker compose up --build