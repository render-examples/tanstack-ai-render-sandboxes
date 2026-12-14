"""Run one reconciliation query against a synthetic statement in SQLite."""
import json
import sqlite3
import sys
import time
from pathlib import Path


def reconcile(schema, statement, query):
    with sqlite3.connect(":memory:") as db:
        db.executescript(schema)
        db.executescript(statement)
        db.execute("PRAGMA query_only = ON")
        allowed = {sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_FUNCTION}
        db.set_authorizer(lambda action, *_: sqlite3.SQLITE_OK if action in allowed else sqlite3.SQLITE_DENY)
        deadline = time.monotonic() + 2
        db.set_progress_handler(lambda: time.monotonic() > deadline, 1000)
        rows = db.execute(query)
        columns = [column[0] for column in rows.description]
        if columns != ["payout_id", "expected_cents", "deposited_cents", "delta_cents"]:
            raise ValueError(f"Unexpected result columns: {columns}")
        result = rows.fetchmany(101)
        if len(result) > 100:
            raise ValueError("Expected at most 100 exceptions")
        return [dict(zip(columns, row)) for row in result]


if __name__ == "__main__":
    schema, statement, query = map(Path, sys.argv[1:])
    print(json.dumps(reconcile(schema.read_text(), statement.read_text(), query.read_bytes().decode("utf-8"))))
