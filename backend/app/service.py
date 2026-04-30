from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from .schema import ACCESSIBILITY_COLUMNS, DATASET_COLUMNS, JOURNEY_STAGES, SYSTEM_CATEGORIES

BASE_DIR = Path(__file__).resolve().parents[1]
DATASET_PATH = BASE_DIR / 'uploads' / 'accessibility-data.csv'
NEGATIVE_PATTERNS = ('not accessible', 'not available', 'not detected', 'absent', 'handrail not available')
POSITIVE_PATTERNS = ('accessible', 'available', 'yes', 'present', 'detected', 'handrail available')
IGNORED_PATTERNS = ('not assessed', 'data not captured', 'no angle captured', 'null', 'undefined')
MAP_LIMIT = 1500


class AccessibilityService:
    def __init__(self) -> None:
        self.dataset_path = DATASET_PATH
        self.dataframe = self._load_dataframe()
        self.class_columns = self._build_class_columns()
        self._precompute_scores()

    def _load_dataframe(self) -> pd.DataFrame:
        frame = pd.read_csv(self.dataset_path, dtype=str).fillna('')
        frame = frame.reindex(columns=DATASET_COLUMNS, fill_value='')
        frame.insert(0, 'row_id', frame.index.astype(str))
        return frame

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
        for index, column in enumerate(ACCESSIBILITY_COLUMNS):
            class_column = f'_cls_{index}'
            self.dataframe[class_column] = self._classify_series(self.dataframe[column])
            class_columns[column] = class_column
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

        for category_name, columns in SYSTEM_CATEGORIES.items():
            stage_frame = self.dataframe[[self.class_columns[column] for column in columns]]
            positive_stage = (stage_frame == 1).sum(axis=1)
            negative_stage = (stage_frame == -1).sum(axis=1)
            assessed_stage = (stage_frame != 0).sum(axis=1)
            self.dataframe[self._category_column_id(category_name, 'positive')] = positive_stage
            self.dataframe[self._category_column_id(category_name, 'negative')] = negative_stage
            self.dataframe[self._category_column_id(category_name, 'assessed')] = assessed_stage
            self.dataframe[self._category_column_id(category_name, 'score')] = np.where(
                assessed_stage > 0,
                np.round((positive_stage / assessed_stage) * 100, 1),
                0.0
            )
            self.dataframe[self._category_column_id(category_name, 'status')] = self.dataframe[
                self._category_column_id(category_name, 'score')
            ].apply(self._status_label)

        for stage_id, stage in JOURNEY_STAGES.items():
            stage_columns = [self.class_columns[column] for column in stage['columns']]
            stage_frame = self.dataframe[stage_columns]
            positive_stage = (stage_frame == 1).sum(axis=1)
            negative_stage = (stage_frame == -1).sum(axis=1)
            assessed_stage = (stage_frame != 0).sum(axis=1)
            self.dataframe[f'{stage_id}_positive'] = positive_stage
            self.dataframe[f'{stage_id}_negative'] = negative_stage
            self.dataframe[f'{stage_id}_assessed'] = assessed_stage
            self.dataframe[f'{stage_id}_score'] = np.where(assessed_stage > 0, np.round((positive_stage / assessed_stage) * 100, 1), 0.0)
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
        for column in ACCESSIBILITY_COLUMNS:
            class_column = self.class_columns[column]
            available = int((frame[class_column] == 1).sum())
            unavailable = int((frame[class_column] == -1).sum())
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

    def _category_scores(self, frame: pd.DataFrame) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        for category_name in SYSTEM_CATEGORIES:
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

    def _category_scores_for_subset(self, frame: pd.DataFrame) -> list[dict[str, Any]]:
        return self._category_scores(frame)

    def _radar_comparison(self, comparison_field: str, first: str | None, second: str | None) -> list[dict[str, Any]]:
        series: list[dict[str, Any]] = []
        for label, value in [('first', first), ('second', second)]:
            if not value:
                continue
            subset = self.dataframe[self.dataframe[comparison_field] == value]
            category_scores = self._category_scores_for_subset(subset)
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
        for stage_id, stage in JOURNEY_STAGES.items():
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

        entrance_accessible = frame[self._category_column_id('Entrance', 'score')] >= 50
        toilets_not_accessible = (
            frame[self._category_column_id('Toilets', 'negative')] > 0
        ) & (frame[self._category_column_id('Toilets', 'assessed')] > 0)

        parking_exists = frame[self.class_columns['Parking Parking space Status']] == 1
        parking_no_tactile = frame[self.class_columns['Parking Tactile paths Status']] == -1

        approach_accessible = frame[self._category_column_id('Approach', 'score')] >= 50
        entrance_not_accessible = (
            frame[self._category_column_id('Entrance', 'negative')] > 0
        ) & (frame[self._category_column_id('Entrance', 'assessed')] > 0)

        internal_routes_accessible = frame[self._category_column_id('Internal Routes', 'score')] >= 50
        toilets_gap = toilets_not_accessible

        patterns = [
            ('Entrance accessible but toilets are not', entrance_accessible & toilets_not_accessible),
            ('Parking space exists but no tactile paths', parking_exists & parking_no_tactile),
            ('Approach is accessible but entrance breaks down', approach_accessible & entrance_not_accessible),
            ('Internal routes work better than toilets', internal_routes_accessible & toilets_gap)
        ]

        total_locations = len(frame)
        results = []
        for label, mask in patterns:
            count = int(mask.sum())
            percentage = round((count / total_locations) * 100, 1) if total_locations else 0.0
            results.append({
                'label': label,
                'count': count,
                'percentage': percentage
            })
        results.sort(key=lambda item: item['count'], reverse=True)
        return results

    def _journey_for_row(self, row: pd.Series) -> list[dict[str, Any]]:
        stages: list[dict[str, Any]] = []
        for stage_id, stage in JOURNEY_STAGES.items():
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
        missing: list[str] = []
        for column in columns:
            class_column = self.class_columns[column]
            if int(row[class_column]) == -1:
                missing.append(column)
        return missing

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
                'missingFeatures': self._missing_features_for_columns(row, ACCESSIBILITY_COLUMNS)[:6]
            })
        return {
            'rows': rows,
            'page': page,
            'pageSize': page_size,
            'totalRows': total_rows,
            'totalPages': total_pages
        }

    def _map_points(self, frame: pd.DataFrame) -> dict[str, Any]:
        mappable = frame.dropna(subset=['Latitude_num', 'Longitude_num'])
        visible = mappable.head(MAP_LIMIT)
        points = []
        for _, row in visible.iterrows():
            points.append({
                'rowId': row['row_id'],
                'couponCode': row['Coupon Code'],
                'city': row['City'],
                'district': row['District'],
                'state': row['State'],
                'locationType': row['Location Type'],
                'latitude': float(row['Latitude_num']),
                'longitude': float(row['Longitude_num']),
                'score': float(row['overall_score']),
                'status': row['overall_status']
            })
        return {
            'points': points,
            'totalMappable': int(len(mappable)),
            'visibleCount': int(len(visible))
        }

    def _filter_options(
        self,
        state: str | None,
        district: str | None,
        city: str | None,
        location_type: str | None
    ) -> dict[str, list[str]]:
        states = sorted(value for value in self.dataframe['State'].dropna().unique().tolist() if value)
        district_source = self._apply_filters(self.dataframe, state, None, None, None, None)
        city_source = self._apply_filters(self.dataframe, state, district, None, None, None)
        location_type_source = self._apply_filters(self.dataframe, state, district, city, None, None)
        coupon_code_source = self._apply_filters(self.dataframe, state, district, city, location_type, None)
        return {
            'states': states,
            'districts': sorted(value for value in district_source['District'].dropna().unique().tolist() if value),
            'cities': sorted(value for value in city_source['City'].dropna().unique().tolist() if value),
            'locationTypes': sorted(value for value in location_type_source['Location Type'].dropna().unique().tolist() if value),
            'couponCodes': sorted(value for value in coupon_code_source['Coupon Code'].dropna().unique().tolist() if value)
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

        ramp = next((item for item in parameter_scores if item['key'] == 'Entrance Ramp Status'), None)
        toilet = next((item for item in parameter_scores if item['key'] == 'Toilet Accessibility Status'), None)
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
        comparison_field_map = {
            'State': 'State',
            'District': 'District'
        }
        comparison_field = comparison_field_map.get(comparison_mode, 'State')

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
        positive_total = int((filtered[list(self.class_columns.values())] == 1).sum().sum())
        negative_total = int((filtered[list(self.class_columns.values())] == -1).sum().sum())
        return {
            'metrics': {
                'totalLocations': int(len(filtered)),
                'overallScore': round(float(filtered['overall_score'].mean()), 1) if not filtered.empty else 0.0,
                'statesCovered': int(filtered['State'].replace('', np.nan).dropna().nunique()),
                'districtsCovered': int(filtered['District'].replace('', np.nan).dropna().nunique()),
                'bestType': best_type['name'] if best_type else 'No data',
                'weakestParameter': least_parameter['label'] if least_parameter else 'No data',
                'accessibleVsNot': {
                    'available': positive_total,
                    'unavailable': negative_total
                }
            },
            'options': options,
            'charts': {
                'stateScores': self._group_scores(filtered, 'State'),
                'districtScores': self._group_scores(filtered, 'District'),
                'locationTypeScores': location_type_scores,
                'parameterScores': parameter_scores,
                'comparisonData': self._comparison_data(comparison_field, comparison_a, comparison_b)
            },
            'insights': self._insights(filtered, comparison_field, comparison_a),
            'table': self._table_rows(filtered, page, page_size),
            'map': self._map_points(filtered),
            'journeySummary': {
                'rowId': selected_row['row_id'] if selected_row is not None else None,
                'couponCode': selected_row['Coupon Code'] if selected_row is not None else None,
                'journeyStages': self._journey_for_row(selected_row) if selected_row is not None else []
            },
            'selectedRowId': selected_row['row_id'] if selected_row is not None else None,
            'comparisonOptions': {
                'states': sorted(value for value in self.dataframe['State'].dropna().unique().tolist() if value),
                'districts': sorted(value for value in self.dataframe['District'].dropna().unique().tolist() if value)
            }
        }

    def detail_payload(self, row_id: str) -> dict[str, Any] | None:
        matches = self.dataframe[self.dataframe['row_id'] == row_id]
        if matches.empty:
            return None
        row = matches.iloc[0]
        return {
            'rowId': row['row_id'],
            'row': {column: row[column] for column in DATASET_COLUMNS},
            'score': {
                'score': float(row['overall_score']),
                'assessed': int(row['overall_assessed']),
                'available': int(row['overall_positive']),
                'unavailable': int(row['overall_negative']),
                'missingFeatures': self._missing_features_for_columns(row, ACCESSIBILITY_COLUMNS),
                'status': row['overall_status']
            },
            'journeyStages': self._journey_for_row(row)
        }

    def refresh(self) -> None:
        self.dataframe = self._load_dataframe()
        self.class_columns = self._build_class_columns()
        self._precompute_scores()
