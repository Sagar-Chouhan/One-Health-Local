"""Regression tests for database-driven supervisor/volunteer visibility."""

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.common.authorization import check_supervisor_jurisdiction
from app.cohv_module.supervisors.repository import get_team_volunteer_ids


@pytest.fixture
def assignment_db():
    engine = create_engine("sqlite://")
    with engine.connect() as connection:
        connection.execute(text("ATTACH DATABASE ':memory:' AS public"))
        connection.execute(text("""
            CREATE TABLE public.cohv_supervisor (
                supervisor_id INTEGER PRIMARY KEY, state_lgd_code INTEGER,
                district_lgd_code INTEGER, department_id INTEGER, block_lgd_code INTEGER
            )
        """))
        connection.execute(text("""
            CREATE TABLE public.volunteer_registration (
                volunteer_id INTEGER PRIMARY KEY, supervisor_id INTEGER,
                state_lgd_code INTEGER, district_lgd_code INTEGER,
                department_id INTEGER, block_lgd_code INTEGER, status TEXT NOT NULL DEFAULT 'ACTIVE'
            )
        """))
        connection.execute(text("""
            INSERT INTO public.cohv_supervisor VALUES (1, 10, 20, 30, 40), (2, 10, 20, 30, 40)
        """))
        connection.execute(text("""
            INSERT INTO public.volunteer_registration
                (volunteer_id, supervisor_id, state_lgd_code, district_lgd_code, department_id, block_lgd_code) VALUES
                (1, 1, 10, 20, 30, 40),
                (2, 1, 10, 20, 30, 41),
                (3, 2, 10, 20, 30, 40),
                (4, NULL, 10, 20, 30, 40),
                (5, 1, 11, 20, 30, 40),
                (6, 1, 10, 21, 30, 40),
                (7, 1, 10, 20, 31, 40)
        """))
        with Session(connection) as db:
            yield db
    engine.dispose()


def test_team_and_record_access_share_direct_assignment_scope(assignment_db):
    assert set(get_team_volunteer_ids(assignment_db, 1)) == {1, 2, 5, 6, 7}
    assert get_team_volunteer_ids(assignment_db, 2) == [3]
    assert get_team_volunteer_ids(assignment_db, 99) == []
    for volunteer_id in range(1, 8):
        assert check_supervisor_jurisdiction(assignment_db, 1, volunteer_id) == (
            volunteer_id in (1, 2, 5, 6, 7)
        )
        assert check_supervisor_jurisdiction(assignment_db, 2, volunteer_id) == (volunteer_id == 3)


@pytest.mark.parametrize("status", ["INACTIVE", "SUSPENDED", "REJECTED", "PENDING"])
def test_only_active_volunteers_are_on_team(assignment_db, status):
    assignment_db.execute(text("UPDATE public.volunteer_registration SET status = :status WHERE volunteer_id = 2"), {"status": status})
    assert 2 not in get_team_volunteer_ids(assignment_db, 1)
    assert not check_supervisor_jurisdiction(assignment_db, 1, 2)


def test_deactivation_and_reinstatement_keep_assignment(assignment_db):
    from app.cohv_module.supervisors.repository import set_volunteer_status

    for column in ("volunteer_code TEXT", "volunteer_name TEXT", "status_remarks TEXT",
                   "approved_by INTEGER", "approved_at TEXT"):
        assignment_db.execute(text(f"ALTER TABLE public.volunteer_registration ADD COLUMN {column}"))
    for status in ("INACTIVE", "ACTIVE"):
        result = set_volunteer_status(assignment_db, supervisor_id=1, volunteer_id=2,
                                      new_status=status, remarks=None)
        assert result["status"] == status
        assert (2 in get_team_volunteer_ids(assignment_db, 1)) == (status == "ACTIVE")
        assert 2 not in get_team_volunteer_ids(assignment_db, 2)


def test_scope_reads_reassignments_from_the_database(assignment_db):
    assignment_db.execute(text("""
        UPDATE public.volunteer_registration SET supervisor_id = 2 WHERE volunteer_id = 2
    """))
    assert set(get_team_volunteer_ids(assignment_db, 1)) == {1, 5, 6, 7}
    assert set(get_team_volunteer_ids(assignment_db, 2)) == {2, 3}
    assert not check_supervisor_jurisdiction(assignment_db, 1, 2)
    assert check_supervisor_jurisdiction(assignment_db, 2, 2)
