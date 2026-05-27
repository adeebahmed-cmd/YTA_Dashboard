from __future__ import annotations

import threading
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from app import service
from app.service import DATASET_PATH


def _watch_csv(path: Path, interval: int = 3) -> None:
    last_mtime = path.stat().st_mtime if path.exists() else None
    while True:
        time.sleep(interval)
        try:
            mtime = path.stat().st_mtime
            if mtime != last_mtime:
                last_mtime = mtime
                service.refresh()
        except FileNotFoundError:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    watcher = threading.Thread(target=_watch_csv, args=(DATASET_PATH,), daemon=True)
    watcher.start()
    yield


app = FastAPI(title='Accessibility Dashboard API', version='0.1.0', lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:3000', 'http://127.0.0.1:3000'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*']
)


@app.get('/health')
def health() -> dict[str, str]:
    return {'status': 'ok'}


@app.get('/api/accessibility/dashboard')
def dashboard(
    state: str | None = None,
    district: str | None = None,
    city: str | None = None,
    location_type: str | None = Query(default=None, alias='locationType'),
    coupon_code: str | None = Query(default=None, alias='couponCode'),
    page: int = 1,
    page_size: int = Query(default=50, alias='pageSize', ge=1, le=200),
    comparison_mode: Literal['State', 'District'] = Query(default='State', alias='comparisonMode'),
    comparison_a: str | None = Query(default=None, alias='comparisonA'),
    comparison_b: str | None = Query(default=None, alias='comparisonB'),
    selected_row_id: str | None = Query(default=None, alias='selectedRowId')
):
    return service.dashboard_payload(
        state=state,
        district=district,
        city=city,
        location_type=location_type,
        coupon_code=coupon_code,
        page=page,
        page_size=page_size,
        comparison_mode=comparison_mode,
        comparison_a=comparison_a,
        comparison_b=comparison_b,
        selected_row_id=selected_row_id
    )


@app.get('/api/accessibility/rows/{row_id}')
def row_detail(row_id: str):
    payload = service.detail_payload(row_id)
    if payload is None:
        raise HTTPException(status_code=404, detail='Row not found')
    return payload


@app.post('/api/accessibility/refresh')
def refresh():
    service.refresh()
    return {'status': 'reloaded'}


@app.post('/api/accessibility/upload')
async def upload(file: UploadFile = File(...)):
    if not file.filename or not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail='Only CSV files are accepted')
    contents = await file.read()
    DATASET_PATH.write_bytes(contents)
    service.refresh()
    return {'status': 'uploaded'}

