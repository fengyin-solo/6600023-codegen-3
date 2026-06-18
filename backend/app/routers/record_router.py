from fastapi import APIRouter, Query, HTTPException
from typing import Optional

from app.models.schemas import (
    ECGRecord,
    ECGRecordSummary,
    SaveRecordRequest,
    RecordListResponse,
    UpdateRecordNoteRequest,
)
from app.services.record_service import (
    save_record,
    get_record,
    delete_record,
    update_record_note,
    list_records,
    get_diagnosis_categories,
    clear_all_records,
)

router = APIRouter()


@router.post("/records", response_model=ECGRecord)
async def create_record(request: SaveRecordRequest):
    """Save an ECG analysis result as a record."""
    record = save_record(request.analysis, request.note)
    return record


@router.get("/records", response_model=RecordListResponse)
async def get_records(
    lead_name: Optional[str] = Query(None, description="Filter by lead name"),
    diagnosis_category: Optional[str] = Query(None, description="Filter by diagnosis category"),
    min_heart_rate: Optional[float] = Query(None, description="Minimum heart rate BPM"),
    max_heart_rate: Optional[float] = Query(None, description="Maximum heart rate BPM"),
    search: Optional[str] = Query(None, description="Search in diagnosis and notes"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=200, description="Max number of records to return"),
):
    """List ECG records with filtering and pagination."""
    result = list_records(
        lead_name=lead_name,
        diagnosis_category=diagnosis_category,
        min_heart_rate=min_heart_rate,
        max_heart_rate=max_heart_rate,
        search=search,
        skip=skip,
        limit=limit,
    )
    return result


@router.get("/records/{record_id}", response_model=ECGRecord)
async def get_single_record(record_id: str):
    """Get a single ECG record by ID with full details."""
    record = get_record(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return record


@router.delete("/records/{record_id}")
async def remove_record(record_id: str):
    """Delete an ECG record by ID."""
    success = delete_record(record_id)
    if not success:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"message": "Record deleted successfully"}


@router.patch("/records/{record_id}/note", response_model=ECGRecord)
async def update_note(record_id: str, request: UpdateRecordNoteRequest):
    """Update the note of an ECG record."""
    record = update_record_note(record_id, request.note)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return record


@router.get("/diagnosis-categories", response_model=list[str])
async def list_diagnosis_categories():
    """Get list of available diagnosis categories for filtering."""
    return get_diagnosis_categories()


@router.delete("/records")
async def remove_all_records():
    """Clear all ECG records (for testing/reset)."""
    count = clear_all_records()
    return {"message": f"Cleared {count} records"}
