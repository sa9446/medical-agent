"""Pydantic models for Module 4 — Lab Results."""
from pydantic import BaseModel
from typing import Optional


class LabTestResult(BaseModel):
    test_name: str
    value: float
    unit: str = ""


class LabResultsIn(BaseModel):
    patient_id: str
    results: list[LabTestResult]


class LabOrderIn(BaseModel):
    patient_id: str
    tests: list[str]        # test names from the catalog
    notes: str = ""


class LabStatusUpdate(BaseModel):
    status: str             # ordered | sample_collected | processing | results_ready
