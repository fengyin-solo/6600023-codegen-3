import uuid
import time
from typing import List, Optional, Dict, Any
from app.models.schemas import (
    ECGAnalysisResponse,
    ECGRecord,
    ECGRecordSummary,
    ArrhythmiaType,
)


_records: Dict[str, ECGRecord] = {}


def _get_diagnosis_category(analysis: ECGAnalysisResponse) -> str:
    event_types = [evt.event_type for evt in analysis.arrhythmia_events]

    if ArrhythmiaType.ST_ELEVATION in event_types:
        return "st_elevation"
    elif ArrhythmiaType.TACHYCARDIA in event_types and ArrhythmiaType.AFIB in event_types:
        return "afib_tachy"
    elif ArrhythmiaType.TACHYCARDIA in event_types:
        return "tachycardia"
    elif ArrhythmiaType.BRADYCARDIA in event_types:
        return "bradycardia"
    elif ArrhythmiaType.AFIB in event_types:
        return "atrial_fibrillation"
    elif ArrhythmiaType.PVC in event_types:
        return "premature_ventricular_contraction"
    else:
        return "normal"


def save_record(analysis: ECGAnalysisResponse, note: Optional[str] = None) -> ECGRecord:
    record_id = str(uuid.uuid4())
    created_at = time.time()

    diagnosis_category = _get_diagnosis_category(analysis)

    record = ECGRecord(
        id=record_id,
        created_at=created_at,
        lead_name=analysis.lead.lead_name,
        heart_rate=analysis.hrv.heart_rate,
        rhythm_diagnosis=analysis.rhythm_diagnosis,
        diagnosis_category=diagnosis_category,
        lead=analysis.lead,
        hrv=analysis.hrv,
        arrhythmia_events=analysis.arrhythmia_events,
        note=note,
    )

    _records[record_id] = record
    return record


def get_record(record_id: str) -> Optional[ECGRecord]:
    return _records.get(record_id)


def delete_record(record_id: str) -> bool:
    if record_id in _records:
        del _records[record_id]
        return True
    return False


def update_record_note(record_id: str, note: Optional[str]) -> Optional[ECGRecord]:
    record = _records.get(record_id)
    if record:
        record.note = note
        return record
    return None


def list_records(
    lead_name: Optional[str] = None,
    diagnosis_category: Optional[str] = None,
    min_heart_rate: Optional[float] = None,
    max_heart_rate: Optional[float] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
) -> Dict[str, Any]:
    records = list(_records.values())

    if lead_name:
        records = [r for r in records if r.lead_name.value == lead_name]

    if diagnosis_category:
        records = [r for r in records if r.diagnosis_category == diagnosis_category]

    if min_heart_rate is not None:
        records = [r for r in records if r.heart_rate >= min_heart_rate]

    if max_heart_rate is not None:
        records = [r for r in records if r.heart_rate <= max_heart_rate]

    if search:
        search_lower = search.lower()
        records = [
            r for r in records
            if search_lower in r.rhythm_diagnosis.lower()
            or (r.note and search_lower in r.note.lower())
        ]

    records.sort(key=lambda r: r.created_at, reverse=True)

    total = len(records)
    paginated = records[skip : skip + limit]

    summaries = [
        ECGRecordSummary(
            id=r.id,
            created_at=r.created_at,
            lead_name=r.lead_name,
            heart_rate=r.heart_rate,
            rhythm_diagnosis=r.rhythm_diagnosis,
            diagnosis_category=r.diagnosis_category,
            note=r.note,
        )
        for r in paginated
    ]

    return {"total": total, "records": summaries}


def get_diagnosis_categories() -> List[str]:
    return [
        "normal",
        "tachycardia",
        "bradycardia",
        "st_elevation",
        "atrial_fibrillation",
        "afib_tachy",
        "premature_ventricular_contraction",
    ]


def clear_all_records() -> int:
    count = len(_records)
    _records.clear()
    return count
