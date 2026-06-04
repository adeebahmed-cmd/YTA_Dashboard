from __future__ import annotations

import csv
import re
from collections import defaultdict
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DISTRICT_SOURCE = BASE_DIR / 'india-districts-lgd.csv'

STATE_DISPLAY_OVERRIDES = {
    'ANDAMAN AND NICOBAR ISLANDS': 'Andaman and Nicobar Islands',
    'DADRA AND NAGAR HAVELI AND DAMAN AND DIU': 'Dadra and Nagar Haveli and Daman and Diu',
    'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU': 'Dadra and Nagar Haveli and Daman and Diu',
    'NCT OF DELHI': 'Delhi',
}

DISTRICT_DISPLAY_OVERRIDES = {
    'NTR': 'NTR',
    'Y.S.R.': 'YSR',
}


def _key(value: str) -> str:
    return re.sub(r'[^a-z0-9]+', '', value.strip().lower())


def _title(value: str) -> str:
    return re.sub(r'\s+', ' ', value.strip()).title()


def _state_display(value: str) -> str:
    normalized = re.sub(r'\s+', ' ', value.strip().upper())
    return STATE_DISPLAY_OVERRIDES.get(normalized, _title(value))


def _district_display(value: str) -> str:
    normalized = re.sub(r'\s+', ' ', value.strip().upper())
    return DISTRICT_DISPLAY_OVERRIDES.get(normalized, _title(value))


def _district_keys(value: str) -> set[str]:
    keys = {_key(value)}
    stripped = re.sub(r'\bdistrict\b', '', value, flags=re.IGNORECASE).strip()
    if stripped:
        keys.add(_key(stripped))
    return keys


def _load_geography() -> tuple[dict[str, str], dict[str, dict[str, str]]]:
    states: dict[str, str] = {}
    districts: dict[str, dict[str, str]] = defaultdict(dict)

    with DISTRICT_SOURCE.open(newline='', encoding='utf-8-sig') as file:
        reader = csv.DictReader(file)
        for row in reader:
            state = _state_display(row.get('State Name', ''))
            district = _district_display(row.get('District Name', ''))
            if not state or not district:
                continue

            states[_key(state)] = state
            states[_key(row.get('State Name', ''))] = state
            for district_key in _district_keys(district) | _district_keys(row.get('District Name', '')):
                districts[state][district_key] = district

    states[_key('Delhi')] = 'Delhi'
    states[_key('National Capital Territory of Delhi')] = 'Delhi'
    return states, dict(districts)


VALID_STATE_BY_KEY, VALID_DISTRICT_BY_STATE = _load_geography()


def normalize_state(value: str) -> str:
    return VALID_STATE_BY_KEY.get(_key(value), '')


def normalize_district(state: str, value: str) -> str:
    if not state:
        return ''
    return VALID_DISTRICT_BY_STATE.get(state, {}).get(_key(value), '')
