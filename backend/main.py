from __future__ import annotations

from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app import service

app = FastAPI(title='Accessibility Dashboard API', version='0.1.0')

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

