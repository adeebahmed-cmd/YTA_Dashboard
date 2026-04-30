DATASET_COLUMNS = [
    'Location Type',
    'Latitude',
    'Longitude',
    'City',
    'State',
    'District',
    'Coupon Code',
    'Created on',
    'Approach Signage Status',
    'Approach Tactile paths Status',
    'Entrance Ramp Value',
    'Entrance Signage Status',
    'Entrance Lift Status',
    'Entrance Ramp Status',
    'Entrance Stairs Status',
    'Entrance Tactile paths Status',
    'Entrance Wheelchair availability Status',
    'Internal Routes Signage Status',
    'Internal Routes Stairs Status',
    'Internal Routes Tactile paths Status',
    'Parking Signage Status',
    'Parking Parking space Status',
    'Parking Tactile paths Status',
    'Toilet Accessibility Status',
    'Toilet Signage Status',
    'Toilet Tactile paths Status',
    'Toilet Type Status',
    'Toilet sink height Status'
]

ACCESSIBILITY_COLUMNS = DATASET_COLUMNS[8:]

SYSTEM_CATEGORIES = {
    'Parking': [
        'Parking Signage Status',
        'Parking Parking space Status',
        'Parking Tactile paths Status'
    ],
    'Approach': [
        'Approach Signage Status',
        'Approach Tactile paths Status'
    ],
    'Entrance': [
        'Entrance Ramp Value',
        'Entrance Signage Status',
        'Entrance Lift Status',
        'Entrance Stairs Status',
        'Entrance Tactile paths Status',
        'Entrance Wheelchair availability Status'
    ],
    'Internal Routes': [
        'Internal Routes Signage Status',
        'Internal Routes Stairs Status',
        'Internal Routes Tactile paths Status'
    ],
    'Toilets': [
        'Toilet Accessibility Status',
        'Toilet Signage Status',
        'Toilet Tactile paths Status',
        'Toilet Type Status',
        'Toilet sink height Status'
    ]
}

JOURNEY_STAGES = {
    'reaching': {
        'title': 'Reaching the place',
        'columns': SYSTEM_CATEGORIES['Parking'] + SYSTEM_CATEGORIES['Approach']
    },
    'entering': {
        'title': 'Entering the place',
        'columns': SYSTEM_CATEGORIES['Entrance']
    },
    'moving': {
        'title': 'Moving inside',
        'columns': SYSTEM_CATEGORIES['Internal Routes']
    },
    'using': {
        'title': 'Using services',
        'columns': SYSTEM_CATEGORIES['Toilets']
    }
}
