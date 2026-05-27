from __future__ import annotations

METADATA_COLUMNS = [
    'Location Type', 'Latitude', 'Longitude', 'City',
    'State', 'District', 'Coupon Code', 'Created on',
]

EXCLUDED_COLUMNS = {
    'Entrance Ramp Value',
    'Accessible Toilet Sink',
    'Entrance Lift',
    'Entrance Ramp',
    'Entrance Stair Handrail Availability',
}

# Ordered list — first matching category wins per column
CATEGORY_KEYWORDS: list[tuple[str, list[str]]] = [
    ('Parking',         ['parking']),
    ('Approach',        ['approach']),
    ('Entrance',        ['entrance']),
    ('Internal Routes', ['internal', 'route']),
    ('Toilet',          ['toilet', 'sink']),
]

CATEGORY_META: dict[str, dict] = {
    'Parking':         {'icon': '🅿️',  'accent': '#0a9396', 'narrative': 'The journey begins here. Can visitors arrive and park with ease?'},
    'Approach':        {'icon': '🚶',  'accent': '#2d6a4f', 'narrative': 'Moving from the parking area toward the building entrance.'},
    'Entrance':        {'icon': '🚪',  'accent': '#ca6702', 'narrative': 'The critical threshold — does the building welcome everyone in?'},
    'Internal Routes': {'icon': '🗺️',  'accent': '#6d597a', 'narrative': 'Once inside, can visitors move freely and independently throughout?'},
    'Toilet':          {'icon': '🚻',  'accent': '#264653', 'narrative': 'Access to facilities — a basic necessity for any extended visit.'},
}

JOURNEY_STAGE_DEFINITIONS: list[tuple[str, str, list[str]]] = [
    ('reaching', 'Reaching the place', ['Parking', 'Approach']),
    ('entering', 'Entering the place', ['Entrance']),
    ('moving',   'Moving inside',      ['Internal Routes']),
    ('using',    'Using services',     ['Toilet']),
]


def derive_schema(csv_columns: list[str]) -> dict:
    """Build accessibility schema dynamically from CSV column headers."""
    ordered: dict[str, list[str]] = {}

    for col in csv_columns:
        col = col.strip()
        if not col or col in METADATA_COLUMNS or col in EXCLUDED_COLUMNS:
            continue
        col_lower = col.lower()
        for category, keywords in CATEGORY_KEYWORDS:
            if any(kw in col_lower for kw in keywords):
                ordered.setdefault(category, []).append(col)
                break

    # Preserve the declared keyword order
    system_categories = {
        cat: ordered[cat]
        for cat, _ in CATEGORY_KEYWORDS
        if cat in ordered
    }

    accessibility_columns = [col for cols in system_categories.values() for col in cols]

    journey_stages: dict[str, dict] = {}
    for stage_id, stage_title, stage_cats in JOURNEY_STAGE_DEFINITIONS:
        cols = [col for cat in stage_cats if cat in system_categories for col in system_categories[cat]]
        if cols:
            journey_stages[stage_id] = {'title': stage_title, 'columns': cols}

    schema_categories = [
        {
            'id': cat.lower().replace(' ', '_'),
            'title': cat,
            'columns': cols,
            **CATEGORY_META.get(cat, {'icon': '📊', 'accent': '#666666', 'narrative': ''}),
        }
        for cat, cols in system_categories.items()
    ]

    return {
        'accessibility_columns': accessibility_columns,
        'system_categories': system_categories,
        'journey_stages': journey_stages,
        'schema_categories': schema_categories,
    }
