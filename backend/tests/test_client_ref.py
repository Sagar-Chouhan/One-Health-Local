import asyncio
from importlib import import_module
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

import pytest
from fastapi import Response
from sqlalchemy.exc import IntegrityError

from app.cohv_module.referrals import service


@pytest.mark.parametrize("race", [False, True])
def test_referral_retry(monkeypatch, race):
    db = Mock()
    saved = service.Referral(referral_id=42, volunteer_id=7, client_ref="offline")
    db.execute.return_value.scalar_one_or_none.side_effect = [None, saved] if race else [saved]
    db.flush.side_effect = IntegrityError("insert", {}, Exception())
    data = Mock(volunteer_id=7, client_ref="offline", village_lgd_code=1)
    data.model_dump.return_value = {"volunteer_id": 7, "client_ref": "offline"}
    for method in ("validate_facility", "validate_volunteer", "validate_village"):
        monkeypatch.setattr(service, method, Mock())
    monkeypatch.setattr(service.attachments, "read_all", Mock(return_value=[]))
    monkeypatch.setattr(service.attachments, "delete_files", Mock())
    photo = {"file_kind": "IMAGE"}
    monkeypatch.setattr(service.attachments, "get_attachments_for_entity", Mock(return_value=[photo]))

    result = service.create_referral(db, data)
    assert result["referral_id"] == 42 and result["duplicate"]
    assert result["photos"] == [photo]
    assert db.add.call_count == db.rollback.call_count == int(race)
    db.commit.assert_not_called()
    service.attachments.delete_files.assert_not_called()
    assert set(db.execute.call_args.args[0].compile().params.values()) == {7, "offline"}


@pytest.mark.parametrize("module,handler,create", [
    ("events", "submit_event_report", "create_event_report"),
    ("awareness", "create_awareness_activity", "create_activity"),
    ("sample_support", "create_sample_support", "create_sample"),
    ("success_stories", "create_success_story", "create_story"),
    ("capacity_building", "create_training_imparted", "create_training_imparted"),
    ("capacity_building", "create_training_attended", "create_training_attended"),
    ("referrals", "post_referral", "create_referral"),
])
@pytest.mark.parametrize("duplicate", [True, False])
def test_post_status(monkeypatch, module, handler, create, duplicate):
    router = import_module(f"app.cohv_module.{module}.router")
    data = SimpleNamespace(volunteer_id=7)
    monkeypatch.setattr(router, "parse_multipart_or_json", AsyncMock(return_value=data))
    target = router if module == "referrals" else router.service
    monkeypatch.setattr(target, create, Mock(return_value={"duplicate": duplicate}))
    endpoint = getattr(router, handler)
    route = next(r for r in router.router.routes if r.endpoint is endpoint)
    response = Response(status_code=route.status_code)
    kwargs = {"volunteer_id": 7}
    if module == "referrals":
        kwargs = {"actor": {"role": "COHV", "volunteer_id": 7}}
    if module == "events":
        kwargs["background_tasks"] = Mock()
    asyncio.run(endpoint(request=Mock(), response=response, db=Mock(), **kwargs))
    assert response.status_code == (200 if duplicate else 201)
