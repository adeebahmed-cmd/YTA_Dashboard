from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from .india_geography import normalize_district, normalize_state
from .schema import METADATA_COLUMNS, derive_schema

BASE_DIR = Path(__file__).resolve().parents[1]
DATASET_PATH = BASE_DIR / 'uploads' / 'accessibility-data.csv'
MAP_POINT_LIMIT = 5000
NEGATIVE_PATTERNS = ('not accessible', 'not available', 'not detected', 'absent', 'handrail not available')
POSITIVE_PATTERNS = ('accessible', 'available', 'yes', 'present', 'detected', 'handrail available')
IGNORED_PATTERNS = ('not assessed', 'data not captured', 'no angle captured', 'null', 'undefined')


class AccessibilityService:
    def __init__(self) -> None:
        self.dataset_path = DATASET_PATH
        self.dataframe = self._load_dataframe()
        self._derive_schema()
        self.class_columns = self._build_class_columns()
        self._precompute_scores()

    def _load_dataframe(self) -> pd.DataFrame:
        try:
            frame = pd.read_csv(self.dataset_path, dtype=str).fillna('')
        except UnicodeDecodeError:
            frame = pd.read_csv(self.dataset_path, dtype=str, encoding='latin1').fillna('')
        # Strip whitespace from column names
        frame.columns = [c.strip() for c in frame.columns]
        # Ensure metadata columns exist
        for col in METADATA_COLUMNS:
            if col not in frame.columns:
                frame[col] = ''
        frame['State'] = frame['State'].astype(str).map(normalize_state)
        frame['District'] = [
            normalize_district(state, district)
            for state, district in zip(frame['State'].astype(str), frame['District'].astype(str))
        ]
        frame.insert(0, 'row_id', frame.index.astype(str))
        return frame

    def _derive_schema(self) -> None:
        csv_cols = [c for c in self.dataframe.columns if c != 'row_id']
        schema = derive_schema(csv_cols)
        self.accessibility_columns: list[str] = schema['accessibility_columns']
        self.system_categories: dict[str, list[str]] = schema['system_categories']
        self.journey_stages: dict[str, dict] = schema['journey_stages']
        self.schema_categories: list[dict] = schema['schema_categories']

    def _find_col(self, category: str, keyword: str) -> str | None:
        return next(
            (c for c in self.system_categories.get(category, []) if keyword in c.lower()),
            None
        )

    def _classify_series(self, series: pd.Series) -> pd.Series:
        normalized = series.astype(str).str.strip().str.lower()
        ignored = normalized.eq('')
        for pattern in IGNORED_PATTERNS:
            ignored = ignored | normalized.str.contains(pattern, regex=False)

        negative = np.zeros(len(series), dtype=bool)
        for pattern in NEGATIVE_PATTERNS:
            negative = negative | normalized.str.contains(pattern, regex=False)
        negative = negative & ~ignored

        positive = np.zeros(len(series), dtype=bool)
        for pattern in POSITIVE_PATTERNS:
            positive = positive | normalized.str.contains(pattern, regex=False)
        positive = positive & ~ignored & ~negative

        values = np.where(positive, 1, np.where(negative, -1, 0))
        return pd.Series(values, index=series.index, dtype='int8')

    def _build_class_columns(self) -> dict[str, str]:
        class_columns: dict[str, str] = {}
        for index, column in enumerate(self.accessibility_columns):
            if column not in self.dataframe.columns:
                self.dataframe[column] = ''
            class_col = f'_cls_{index}'
            self.dataframe[class_col] = self._classify_series(self.dataframe[column])
            class_columns[column] = class_col
        return class_columns

    def _category_column_id(self, category_name: str, suffix: str) -> str:
        safe_name = category_name.lower().replace(' ', '_')
        return f'category_{safe_name}_{suffix}'

    def _precompute_scores(self) -> None:
        class_frame = self.dataframe[list(self.class_columns.values())]
        positive = (class_frame == 1).sum(axis=1)
        negative = (class_frame == -1).sum(axis=1)
        assessed = (class_frame != 0).sum(axis=1)
        self.dataframe['overall_positive'] = positive
        self.dataframe['overall_negative'] = negative
        self.dataframe['overall_assessed'] = assessed
        self.dataframe['overall_score'] = np.where(assessed > 0, np.round((positive / assessed) * 100, 1), 0.0)
        self.dataframe['overall_status'] = self.dataframe['overall_score'].apply(self._status_label)
        self.dataframe['Latitude_num'] = pd.to_numeric(self.dataframe['Latitude'], errors='coerce')
        self.dataframe['Longitude_num'] = pd.to_numeric(self.dataframe['Longitude'], errors='coerce')

        for category_name, columns in self.system_categories.items():
            stage_frame = self.dataframe[[self.class_columns[c] for c in columns]]
            pos = (stage_frame == 1).sum(axis=1)
            neg = (stage_frame == -1).sum(axis=1)
            asm = (stage_frame != 0).sum(axis=1)
            self.dataframe[self._category_column_id(category_name, 'positive')] = pos
            self.dataframe[self._category_column_id(category_name, 'negative')] = neg
            self.dataframe[self._category_column_id(category_name, 'assessed')] = asm
            self.dataframe[self._category_column_id(category_name, 'score')] = np.where(
                asm > 0, np.round((pos / asm) * 100, 1), 0.0
            )
            self.dataframe[self._category_column_id(category_name, 'status')] = self.dataframe[
                self._category_column_id(category_name, 'score')
            ].apply(self._status_label)

        for stage_id, stage in self.journey_stages.items():
            stage_cols = [self.class_columns[c] for c in stage['columns']]
            stage_frame = self.dataframe[stage_cols]
            pos = (stage_frame == 1).sum(axis=1)
            neg = (stage_frame == -1).sum(axis=1)
            asm = (stage_frame != 0).sum(axis=1)
            self.dataframe[f'{stage_id}_positive'] = pos
            self.dataframe[f'{stage_id}_negative'] = neg
            self.dataframe[f'{stage_id}_assessed'] = asm
            self.dataframe[f'{stage_id}_score'] = np.where(asm > 0, np.round((pos / asm) * 100, 1), 0.0)
            self.dataframe[f'{stage_id}_status'] = self.dataframe[f'{stage_id}_score'].apply(self._status_label)

    def _status_label(self, score: float) -> str:
        if score >= 75:
            return 'High'
        if score >= 45:
            return 'Moderate'
        return 'Poor'

    def _apply_filters(
        self,
        frame: pd.DataFrame,
        state: str | None,
        district: str | None,
        city: str | None,
        location_type: str | None,
        coupon_code: str | None
    ) -> pd.DataFrame:
        filtered = frame
        if state:
            filtered = filtered[filtered['State'] == state]
        if district:
            filtered = filtered[filtered['District'] == district]
        if city:
            filtered = filtered[filtered['City'] == city]
        if location_type:
            filtered = filtered[filtered['Location Type'] == location_type]
        if coupon_code:
            filtered = filtered[filtered['Coupon Code'] == coupon_code]
        return filtered

    def _group_scores(self, frame: pd.DataFrame, field: str) -> list[dict[str, Any]]:
        if frame.empty:
            return []
        if field in {'State', 'District'}:
            frame = frame[frame[field].astype(str).str.strip() != '']
            if frame.empty:
                return []
        grouped = (
            frame.groupby(field, dropna=False)
            .agg(score=('overall_score', 'mean'), locations=('row_id', 'count'))
            .reset_index()
            .rename(columns={field: 'name'})
        )
        grouped['score'] = grouped['score'].round(1)
        grouped['name'] = grouped['name'].replace('', 'Unknown')
        grouped = grouped.sort_values(['score', 'locations'], ascending=[False, False])
        return grouped.to_dict(orient='records')

    def _parameter_availability(self, frame: pd.DataFrame) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        for column in self.accessibility_columns:
            class_col = self.class_columns[column]
            available = int((frame[class_col] == 1).sum())
            unavailable = int((frame[class_col] == -1).sum())
            total_assessed = available + unavailable
            score = round((available / total_assessed) * 100, 1) if total_assessed else 0.0
            results.append({
                'key': column,
                'label': column,
                'available': available,
                'unavailable': unavailable,
                'totalAssessed': total_assessed,
                'score': score
            })
        return results

    def _entrance_ramp_values(self, frame: pd.DataFrame) -> dict[str, Any]:
        column = 'Entrance Ramp Value'
        total = int(len(frame))
        if column not in frame.columns or frame.empty:
            return {
                'total': total,
                'recorded': 0,
                'missing': total,
                'accessible': 0,
                'moderate': 0,
                'notAccessible': 0,
                'items': []
            }

        normalized = frame[column].astype(str).str.strip()
        lower = normalized.str.lower()
        missing_mask = normalized.eq('')
        moderate_mask = lower.str.contains('moderately accessible', regex=False)
        not_accessible_mask = lower.str.contains('not accessible', regex=False)
        accessible_mask = (
            lower.str.contains('accessible', regex=False)
            & ~moderate_mask
            & ~not_accessible_mask
        )
        items = [
            {
                'label': 'Perfectly Usable Ramp',
                'count': int(accessible_mask.sum()),
                'tone': 'good'
            },
            {
                'label': 'Moderately Steep Ramp',
                'count': int(moderate_mask.sum()),
                'tone': 'warning'
            },
            {
                'label': 'Ramp Too Steep',
                'count': int(not_accessible_mask.sum()),
                'tone': 'poor'
            },
            {
                'label': 'No ramp value recorded',
                'count': int(missing_mask.sum()),
                'tone': 'muted'
            }
        ]
        for item in items:
            item['percentage'] = round((item['count'] / total) * 100, 1) if total else 0.0

        return {
            'total': total,
            'recorded': int((~missing_mask).sum()),
            'missing': int(missing_mask.sum()),
            'accessible': int(accessible_mask.sum()),
            'moderate': int(moderate_mask.sum()),
            'notAccessible': int(not_accessible_mask.sum()),
            'items': items
        }

    def _category_scores(self, frame: pd.DataFrame) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        for category_name in self.system_categories:
            available = int(frame[self._category_column_id(category_name, 'positive')].sum())
            unavailable = int(frame[self._category_column_id(category_name, 'negative')].sum())
            assessed = int(frame[self._category_column_id(category_name, 'assessed')].sum())
            score = round((available / assessed) * 100, 1) if assessed else 0.0
            results.append({
                'category': category_name,
                'accessible': available,
                'notAccessible': unavailable,
                'assessed': assessed,
                'score': score,
                'notAccessiblePercent': round((unavailable / assessed) * 100, 1) if assessed else 0.0
            })
        return results

    def _radar_comparison(self, comparison_field: str, first: str | None, second: str | None) -> list[dict[str, Any]]:
        series: list[dict[str, Any]] = []
        for label, value in [('first', first), ('second', second)]:
            if not value:
                continue
            subset = self.dataframe[self.dataframe[comparison_field] == value]
            category_scores = self._category_scores(subset)
            if not category_scores:
                continue
            series.append({
                'key': label,
                'label': value,
                'categories': [{'category': item['category'], 'score': item['score']} for item in category_scores]
            })
        return series

    def _funnel_data(self, frame: pd.DataFrame) -> list[dict[str, Any]]:
        stages: list[dict[str, Any]] = []
        for stage_id, stage in self.journey_stages.items():
            available = int(frame[f'{stage_id}_positive'].sum())
            unavailable = int(frame[f'{stage_id}_negative'].sum())
            assessed = int(frame[f'{stage_id}_assessed'].sum())
            score = round((available / assessed) * 100, 1) if assessed else 0.0
            stages.append({
                'id': stage_id,
                'label': stage['title'].replace(' the place', '').replace(' inside', ''),
                'score': score,
                'accessible': available,
                'notAccessible': unavailable,
                'assessed': assessed
            })
        return stages

    def _incomplete_patterns(self, frame: pd.DataFrame) -> list[dict[str, Any]]:
        if frame.empty:
            return []

        patterns: list[tuple[str, Any]] = []

        entrance_col_id = self._category_column_id('Entrance', 'score')
        toilet_neg_col_id = self._category_column_id('Toilet', 'negative')
        toilet_asm_col_id = self._category_column_id('Toilet', 'assessed')
        approach_col_id = self._category_column_id('Approach', 'score')
        entrance_neg_col_id = self._category_column_id('Entrance', 'negative')
        entrance_asm_col_id = self._category_column_id('Entrance', 'assessed')
        internal_col_id = self._category_column_id('Internal Routes', 'score')

        if entrance_col_id in frame.columns and toilet_neg_col_id in frame.columns:
            entrance_accessible = frame[entrance_col_id] >= 50
            toilets_not_accessible = (frame[toilet_neg_col_id] > 0) & (frame[toilet_asm_col_id] > 0)
            patterns.append(('Entrance accessible but toilets are not', entrance_accessible & toilets_not_accessible))

        parking_space_col = self._find_col('Parking', 'space') or self._find_col('Parking', 'parking')
        parking_tactile_col = self._find_col('Parking', 'tactile')
        if parking_space_col and parking_tactile_col:
            parking_exists = frame[self.class_columns[parking_space_col]] == 1
            parking_no_tactile = frame[self.class_columns[parking_tactile_col]] == -1
            patterns.append(('Parking space exists but no tactile paths', parking_exists & parking_no_tactile))

        if approach_col_id in frame.columns and entrance_neg_col_id in frame.columns:
            approach_accessible = frame[approach_col_id] >= 50
            entrance_not_accessible = (frame[entrance_neg_col_id] > 0) & (frame[entrance_asm_col_id] > 0)
            patterns.append(('Approach is accessible but entrance breaks down', approach_accessible & entrance_not_accessible))

        if internal_col_id in frame.columns and toilet_neg_col_id in frame.columns:
            internal_accessible = frame[internal_col_id] >= 50
            patterns.append(('Internal routes work better than toilets', internal_accessible & toilets_not_accessible))

        total_locations = len(frame)
        results = []
        for label, mask in patterns:
            count = int(mask.sum())
            percentage = round((count / total_locations) * 100, 1) if total_locations else 0.0
            results.append({'label': label, 'count': count, 'percentage': percentage})
        results.sort(key=lambda item: item['count'], reverse=True)
        return results

    def _journey_for_row(self, row: pd.Series) -> list[dict[str, Any]]:
        stages: list[dict[str, Any]] = []
        for stage_id, stage in self.journey_stages.items():
            score = float(row[f'{stage_id}_score'])
            stages.append({
                'id': stage_id,
                'title': stage['title'],
                'score': score,
                'assessed': int(row[f'{stage_id}_assessed']),
                'available': int(row[f'{stage_id}_positive']),
                'unavailable': int(row[f'{stage_id}_negative']),
                'missingFeatures': self._missing_features_for_columns(row, stage['columns']),
                'status': self._status_label(score)
            })
        return stages

    def _missing_features_for_columns(self, row: pd.Series, columns: list[str]) -> list[str]:
        return [col for col in columns if col in self.class_columns and int(row[self.class_columns[col]]) == -1]

    def _present_features_for_columns(self, row: pd.Series, columns: list[str]) -> list[str]:
        return [col for col in columns if col in self.class_columns and int(row[self.class_columns[col]]) == 1]

    def _table_rows(self, frame: pd.DataFrame, page: int, page_size: int) -> dict[str, Any]:
        total_rows = int(len(frame))
        total_pages = max(1, (total_rows + page_size - 1) // page_size)
        page = min(max(page, 1), total_pages)
        start = (page - 1) * page_size
        page_frame = frame.iloc[start:start + page_size]
        rows = []
        for _, row in page_frame.iterrows():
            rows.append({
                'rowId': row['row_id'],
                'couponCode': row['Coupon Code'],
                'state': row['State'],
                'district': row['District'],
                'city': row['City'],
                'locationType': row['Location Type'],
                'overallScore': float(row['overall_score']),
                'status': row['overall_status'],
                'missingFeatures': self._missing_features_for_columns(row, self.accessibility_columns)[:6]
            })
        return {
            'rows': rows,
            'page': page,
            'pageSize': page_size,
            'totalRows': total_rows,
            'totalPages': total_pages
        }

    def _map_points(self, frame: pd.DataFrame, selected_row_id: str | None = None) -> dict[str, Any]:
        mappable = frame.dropna(subset=['Latitude_num', 'Longitude_num'])
        total_mappable = int(len(mappable))

        if total_mappable > MAP_POINT_LIMIT:
            positions = np.linspace(0, total_mappable - 1, MAP_POINT_LIMIT, dtype=int)
            point_frame = mappable.iloc[positions]
            if selected_row_id:
                selected = mappable[mappable['row_id'] == selected_row_id]
                if not selected.empty and selected.iloc[0]['row_id'] not in set(point_frame['row_id']):
                    point_frame = pd.concat([selected.iloc[:1], point_frame]).drop_duplicates('row_id')
        else:
            point_frame = mappable

        if point_frame.empty:
            points = []
        else:
            class_frame = point_frame[list(self.class_columns.values())]
            point_frame = point_frame.assign(missingFeaturesCount=(class_frame == -1).sum(axis=1))
            points = (
                point_frame[[
                    'row_id',
                    'Coupon Code',
                    'City',
                    'District',
                    'State',
                    'Location Type',
                    'Latitude_num',
                    'Longitude_num',
                    'overall_score',
                    'missingFeaturesCount',
                    'overall_status',
                ]]
                .rename(columns={
                    'row_id': 'rowId',
                    'Coupon Code': 'couponCode',
                    'City': 'city',
                    'District': 'district',
                    'State': 'state',
                    'Location Type': 'locationType',
                    'Latitude_num': 'latitude',
                    'Longitude_num': 'longitude',
                    'overall_score': 'score',
                    'overall_status': 'status',
                })
                .to_dict(orient='records')
            )
        return {
            'points': points,
            'totalMappable': total_mappable,
            'visibleCount': int(len(points))
        }

    def _filter_options(
        self,
        state: str | None,
        district: str | None,
        city: str | None,
        location_type: str | None
    ) -> dict[str, list[str]]:
        states = sorted(v for v in self.dataframe['State'].dropna().unique() if v)
        district_source = self._apply_filters(self.dataframe, state, None, None, None, None)
        city_source = self._apply_filters(self.dataframe, state, district, None, None, None)
        location_type_source = self._apply_filters(self.dataframe, state, district, city, None, None)
        coupon_code_source = self._apply_filters(self.dataframe, state, district, city, location_type, None)
        return {
            'states': states,
            'districts': sorted(v for v in district_source['District'].dropna().unique() if v),
            'cities': sorted(v for v in city_source['City'].dropna().unique() if v),
            'locationTypes': sorted(v for v in location_type_source['Location Type'].dropna().unique() if v),
            'couponCodes': sorted(v for v in coupon_code_source['Coupon Code'].dropna().unique() if v)
        }

    def _comparison_data(self, field: str, first: str | None, second: str | None) -> list[dict[str, Any]]:
        if not first and not second:
            return []
        results = []
        for value in [first, second]:
            if not value:
                continue
            subset = self.dataframe[self.dataframe[field] == value]
            if subset.empty:
                continue
            results.append({
                'name': value,
                'score': round(float(subset['overall_score'].mean()), 1),
                'locations': int(len(subset))
            })
        return results

    def _insights(self, frame: pd.DataFrame, comparison_field: str, comparison_value: str | None) -> list[str]:
        if frame.empty:
            return ['No data matches the current filters. Try broadening the selection.']

        insights: list[str] = []
        parameter_scores = [item for item in self._parameter_availability(frame) if item['totalAssessed'] > 0]
        parameter_scores.sort(key=lambda item: item['score'])
        if parameter_scores:
            insights.append(f"{parameter_scores[0]['label']} is the least accessible parameter in this selection.")

        location_type_scores = self._group_scores(frame, 'Location Type')
        if len(location_type_scores) > 1:
            highest = location_type_scores[0]
            lowest = location_type_scores[-1]
            insights.append(f"{lowest['name']} trails {highest['name']} by {highest['score'] - lowest['score']:.1f} points.")

        ramp_col = self._find_col('Entrance', 'ramp')
        toilet_cols = self.system_categories.get('Toilet', [])
        if ramp_col and toilet_cols:
            ramp = next((item for item in parameter_scores if item['key'] == ramp_col), None)
            toilet = next((item for item in parameter_scores if item['key'] == toilet_cols[0]), None)
            if ramp and toilet and ramp['score'] > toilet['score']:
                insights.append('Entrance ramp access is stronger than toilet accessibility in this filtered selection.')

        if comparison_value:
            overall = float(frame['overall_score'].mean())
            comparison_rows = frame[frame[comparison_field] == comparison_value]
            if not comparison_rows.empty:
                comparison_score = float(comparison_rows['overall_score'].mean())
                relation = 'below' if comparison_score < overall else 'above'
                insights.append(f'{comparison_value} performs {relation} the filtered average by {abs(comparison_score - overall):.1f} points.')

        return insights[:4]

    def dashboard_payload(
        self,
        state: str | None,
        district: str | None,
        city: str | None,
        location_type: str | None,
        coupon_code: str | None,
        page: int,
        page_size: int,
        comparison_mode: str,
        comparison_a: str | None,
        comparison_b: str | None,
        selected_row_id: str | None
    ) -> dict[str, Any]:
        filtered = self._apply_filters(self.dataframe, state, district, city, location_type, coupon_code)
        options = self._filter_options(state, district, city, location_type)
        comparison_field = 'District' if comparison_mode == 'District' else 'State'

        selected_row = None
        if selected_row_id:
            selected_matches = filtered[filtered['row_id'] == selected_row_id]
            if not selected_matches.empty:
                selected_row = selected_matches.iloc[0]
        if selected_row is None and not filtered.empty:
            selected_row = filtered.iloc[0]

        parameter_scores = self._parameter_availability(filtered)
        least_parameter = min((item for item in parameter_scores if item['totalAssessed'] > 0), key=lambda item: item['score'], default=None)
        location_type_scores = self._group_scores(filtered, 'Location Type')
        best_type = location_type_scores[0] if location_type_scores else None
        full_count = int((filtered['overall_score'] >= 80).sum())
        partial_count = int(((filtered['overall_score'] >= 20) & (filtered['overall_score'] < 80)).sum())
        none_count = int((filtered['overall_score'] < 20).sum())

        return {
            'metrics': {
                'totalLocations': int(len(filtered)),
                'totalAuditedLocations': int(len(self.dataframe)),
                'overallScore': round(float(filtered['overall_score'].mean()), 1) if not filtered.empty else 0.0,
                'statesCovered': int(filtered['State'].replace('', np.nan).dropna().nunique()),
                'districtsCovered': int(filtered['District'].replace('', np.nan).dropna().nunique()),
                'bestType': best_type['name'] if best_type else 'No data',
                'weakestParameter': least_parameter['label'] if least_parameter else 'No data',
                'locationCompliance': {'full': full_count, 'partial': partial_count, 'none': none_count}
            },
            'options': options,
            'charts': {
                'stateScores': self._group_scores(filtered, 'State'),
                'districtScores': self._group_scores(filtered, 'District'),
                'locationTypeScores': location_type_scores,
                'parameterScores': parameter_scores,
                'entranceRampValues': self._entrance_ramp_values(filtered),
                'comparisonData': self._comparison_data(comparison_field, comparison_a, comparison_b)
            },
            'insights': self._insights(filtered, comparison_field, comparison_a),
            'table': self._table_rows(filtered, page, page_size),
            'map': self._map_points(filtered, selected_row_id),
            'journeySummary': {
                'rowId': selected_row['row_id'] if selected_row is not None else None,
                'couponCode': selected_row['Coupon Code'] if selected_row is not None else None,
                'journeyStages': self._journey_for_row(selected_row) if selected_row is not None else []
            },
            'selectedRowId': selected_row['row_id'] if selected_row is not None else None,
            'comparisonOptions': {
                'states': sorted(v for v in self.dataframe['State'].dropna().unique() if v),
                'districts': sorted(v for v in self.dataframe['District'].dropna().unique() if v)
            },
            'schema': {'categories': self.schema_categories}
        }

    def detail_payload(self, row_id: str) -> dict[str, Any] | None:
        matches = self.dataframe[self.dataframe['row_id'] == row_id]
        if matches.empty:
            return None
        row = matches.iloc[0]
        csv_columns = [c for c in self.dataframe.columns if not c.startswith('_cls_') and c not in (
            'row_id', 'overall_positive', 'overall_negative', 'overall_assessed',
            'overall_score', 'overall_status', 'Latitude_num', 'Longitude_num'
        ) and not c.startswith('category_') and not any(
            row[c] == row[f'{s}_score'] for s in self.journey_stages
            if f'{s}_score' in self.dataframe.columns
        )]
        # Simpler: return all original CSV columns
        original_cols = [c for c in self.dataframe.columns if not c.startswith('_') and c != 'row_id'
                         and not c.endswith('_num') and not c.endswith('_status') and not c.endswith('_score')
                         and not c.endswith('_positive') and not c.endswith('_negative') and not c.endswith('_assessed')
                         and not c.startswith('category_') and c not in {f'{s}_positive' for s in self.journey_stages}
                         and c not in {f'{s}_negative' for s in self.journey_stages}
                         and c not in {f'{s}_assessed' for s in self.journey_stages}]
        return {
            'rowId': row['row_id'],
            'row': {col: str(row[col]) for col in original_cols if col in row.index},
            'score': {
                'score': float(row['overall_score']),
                'assessed': int(row['overall_assessed']),
                'available': int(row['overall_positive']),
                'unavailable': int(row['overall_negative']),
                'missingFeatures': self._missing_features_for_columns(row, self.accessibility_columns),
                'presentFeatures': self._present_features_for_columns(row, self.accessibility_columns),
                'status': row['overall_status']
            },
            'journeyStages': self._journey_for_row(row)
        }

    def refresh(self) -> None:
        self.dataframe = self._load_dataframe()
        self._derive_schema()
        self.class_columns = self._build_class_columns()
        self._precompute_scores()
