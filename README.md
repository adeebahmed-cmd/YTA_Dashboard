# Accessibility Dashboard

This project now uses a FastAPI backend for server-side aggregation so the dashboard stays responsive with the 200k+ row dataset.

## Active architecture

Frontend:

- Next.js app in the repo root
- Fetches dashboard data through Next.js proxy routes

Backend:

- FastAPI app in `backend/`
- Loads the dataset once from disk
- Applies filters, scoring, aggregation, pagination, and map-point limiting on the server

Dataset copies:

- Frontend upload copy: `public/uploads/accessibility-data.csv`
- Frontend Excel copy: `public/uploads/accessibility-data.xlsx`
- Backend active file: `backend/uploads/accessibility-data.csv`

## Run everything with one command

Use this from the project root:

```powershell
npm run dev
```

That starts:

- FastAPI backend on `http://127.0.0.1:8010`
- Next.js frontend on `http://localhost:3000`

## Run with Docker

Install Docker Desktop, then run this from the project root:

```powershell
docker compose up --build
```

Open:

```text
http://localhost:3000
```

To stop it, press `Ctrl+C` in the terminal. The active CSV is mounted from:

```text
backend/uploads/accessibility-data.csv
```

So replacing that file on the computer also updates the file used inside Docker.

## Individual scripts

If you ever want to run them separately:

```powershell
npm run dev:backend
npm run dev:frontend
```

## Backend endpoints

- `GET /health`
- `GET /api/accessibility/dashboard`
- `GET /api/accessibility/rows/{row_id}`
- `POST /api/accessibility/refresh`

## Exact dataset columns

The backend and frontend both use these exact headers without renaming:

- `Location Type`
- `Latitude`
- `Longitude`
- `City`
- `State`
- `District`
- `Coupon Code`
- `Created on`
- `Approach Signage Status`
- `Approach Tactile paths Status`
- `Entrance Ramp Value`
- `Entrance Signage Status`
- `Entrance Lift Status`
- `Entrance Ramp Status`
- `Entrance Stairs Status`
- `Entrance Tactile paths Status`
- `Entrance Wheelchair availability Status`
- `Internal Routes Signage Status`
- `Internal Routes Stairs Status`
- `Internal Routes Tactile paths Status`
- `Parking Signage Status`
- `Parking Parking space Status`
- `Parking Tactile paths Status`
- `Toilet Accessibility Status`
- `Toilet Signage Status`
- `Toilet Tactile paths Status`
- `Toilet Type Status`
- `Toilet sink height Status`

## Scoring rules

Positive patterns:

- `Accessible`
- `Available`
- `Yes`
- `Present`
- `detected`

Negative patterns:

- `Not Accessible`
- `Not Available`
- `No`
- `Absent`
- `not detected`

Ignored patterns:

- blank
- `Not Assessed`
- `Data not captured`
- `No Angle captured`

Formula:

```text
score = (positive / assessed) * 100
```

## Journey mapping

- Reaching: `Parking ...` columns + `Approach ...` columns
- Entering: all `Entrance ...` columns
- Moving: all `Internal Routes ...` columns
- Using: all `Toilet ...` columns

## Backend upload path

For the FastAPI path, place the active file here:

- `backend/uploads/accessibility-data.csv`

If you replace the backend CSV while the API is running, call:

```powershell
Invoke-WebRequest -Method Post -Uri http://127.0.0.1:8010/api/accessibility/refresh
```

## Key files

- `package.json`
- `components/dashboard.tsx`
- `components/detail-drawer.tsx`
- `components/map/accessibility-map.tsx`
- `app/api/accessibility/dashboard/route.ts`
- `app/api/accessibility/rows/[rowId]/route.ts`
- `app/api/accessibility/refresh/route.ts`
- `backend/main.py`
- `backend/app/service.py`
- `backend/requirements.txt`
