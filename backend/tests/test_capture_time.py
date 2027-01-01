from datetime import timedelta

import pytest
from pydantic import TypeAdapter, ValidationError

from app.cohv_module.awareness.schemas import AwarenessActivityCreate
from app.cohv_module.capacity_building.schemas import TrainingAttendedCreate, TrainingImpartedCreate
from app.cohv_module.events.schemas import EventReportForm
from app.cohv_module.referrals.schema import ReferralCreate
from app.cohv_module.sample_support.schemas import SampleSupportCreate
from app.cohv_module.success_stories.schemas import SuccessStoryCreate


@pytest.mark.parametrize("schema", [
    AwarenessActivityCreate, TrainingAttendedCreate, TrainingImpartedCreate,
    EventReportForm, ReferralCreate, SampleSupportCreate, SuccessStoryCreate,
])
def test_optional_device_timestamp(schema):
    field = schema.model_fields["captured_at"]
    assert field.default is None
    adapter = TypeAdapter(field.annotation)
    captured = adapter.validate_python("2026-12-29T08:50:12.345Z")
    assert captured.microsecond == 345000
    assert captured.utcoffset() == timedelta(0)
    assert captured == adapter.validate_json('"2026-12-29T14:20:12.345+05:30"')
    with pytest.raises(ValidationError):
        adapter.validate_python("2026-12-29T08:50:12")
