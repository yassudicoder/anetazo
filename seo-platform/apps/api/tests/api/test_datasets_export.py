"""Dataset export: every record (or the current search/sort) downloadable as CSV, Excel or PDF, so a client can
take their data with them."""

from __future__ import annotations

import io

from openpyxl import load_workbook

API = "/api/v1"


async def _make_dataset(authed) -> dict:
    body = {
        "name": "Engineering colleges",
        "fields": [
            {"key": "name", "label": "Name", "type": "text"},
            {"key": "city", "label": "City", "type": "text"},
            {"key": "tags", "label": "Tags", "type": "list"},
        ],
        "key_field": "name",
    }
    ds = (await authed.post(f"{API}/datasets", json=body)).json()
    await authed.post(f"{API}/datasets/{ds['id']}/records", json={"data": {"name": "Acme College", "city": "Pune", "tags": ["engineering", "top"]}})
    await authed.post(f"{API}/datasets/{ds['id']}/records", json={"data": {"name": "Beta Institute", "city": "Mumbai", "tags": []}})
    return ds


async def test_export_csv_has_every_record(authed):
    ds = await _make_dataset(authed)
    r = await authed.get(f"{API}/datasets/{ds['id']}/export.csv")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert "attachment" in r.headers["content-disposition"]
    text = r.content.decode("utf-8-sig")
    assert "Name,City,Tags" in text.splitlines()[0]
    assert "Acme College" in text and "Pune" in text
    assert "Beta Institute" in text


async def test_export_xlsx_is_a_real_workbook(authed):
    ds = await _make_dataset(authed)
    r = await authed.get(f"{API}/datasets/{ds['id']}/export.xlsx")
    assert r.status_code == 200
    assert "spreadsheetml" in r.headers["content-type"]
    wb = load_workbook(io.BytesIO(r.content))
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    assert rows[0][:3] == ("Name", "City", "Tags")
    names = {row[0] for row in rows[1:]}
    assert names == {"Acme College", "Beta Institute"}


async def test_export_pdf_is_a_pdf(authed):
    ds = await _make_dataset(authed)
    r = await authed.get(f"{API}/datasets/{ds['id']}/export.pdf")
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert r.content.startswith(b"%PDF")


async def test_export_respects_search(authed):
    ds = await _make_dataset(authed)
    r = await authed.get(f"{API}/datasets/{ds['id']}/export.csv", params={"q": "mumbai"})
    text = r.content.decode("utf-8-sig")
    assert "Beta Institute" in text
    assert "Acme College" not in text
