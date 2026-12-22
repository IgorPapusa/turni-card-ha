"""Integrazione Turni: API per la card calendario turni e frontend."""
from __future__ import annotations

import json
import logging
import shutil
from datetime import date, datetime, timedelta
from pathlib import Path

from aiohttp import web

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

DOMAIN = "turni"
CAL_TURNI = "calendar.turni"
CAL_STORICO = "calendar.storico_turni"
CODICI = {"1", "2", "3", "R", "RE", "MS", "CO", "COH", "PE", "FE", "FER",
          "MAL", "ROL", "ST", "AS", "SP", "AR", "X", ""}

WWW_DIR = "community/turni"
FRONT_FILES = ["turni-card.js", "turni-popup.js"]
CARD_URL = f"/local/{WWW_DIR}/turni-card.js"
POPUP_URL = f"/local/{WWW_DIR}/turni-popup.js"


def _parse_rec(raw: str) -> dict | None:
    """Descrizione evento -> dict con codice, orari, pausa, extra."""
    raw = (raw or "").strip()
    if not raw:
        return None
    if not raw.startswith("{"):
        return {"codice": raw}
    try:
        d = json.loads(raw)
    except ValueError:
        return None
    if not isinstance(d, dict) or not d.get("c"):
        return None
    rec: dict = {"codice": str(d["c"])}
    if d.get("s") and d.get("e"):
        ore = {"s": d["s"], "e": d["e"]}
        if d.get("bs") and d.get("be"):
            ore["bs"], ore["be"] = d["bs"], d["be"]
        rec["ore"] = ore
    x = d.get("x")
    if isinstance(x, dict) and x.get("c") and x.get("s") and x.get("e"):
        rec["extra"] = {"c": str(x["c"]), "s": x["s"], "e": x["e"]}
    return rec


def _build_description(rec: dict) -> str:
    """Record -> descrizione evento. Codice semplice se non ci sono orari/extra."""
    if not rec.get("ore") and not rec.get("extra"):
        return rec["codice"]
    out: dict = {"c": rec["codice"]}
    if rec.get("ore"):
        out.update({"s": rec["ore"]["s"], "e": rec["ore"]["e"]})
        if rec["ore"].get("bs"):
            out.update({"bs": rec["ore"]["bs"], "be": rec["ore"]["be"]})
    if rec.get("extra"):
        out["x"] = rec["extra"]
    return json.dumps(out, ensure_ascii=False)


async def _calendar_events(hass: HomeAssistant, entity: str,
                           start: date, end: date) -> dict[str, str]:
    """Ritorna {AAAA-MM-GG: descrizione} per l'intervallo [start, end)."""
    from homeassistant.components.calendar import async_get_events  # noqa: WPS433

    out: dict[str, str] = {}
    try:
        events = await async_get_events(
            hass, entity,
            datetime.combine(start, datetime.min.time()),
            datetime.combine(end, datetime.min.time()),
        )
    except Exception as err:  # noqa: BLE001
        _LOGGER.warning("Lettura %s fallita: %s", entity, err)
        return out
    for ev in events:
        day = ev.start.strftime("%Y-%m-%d") if hasattr(ev.start, "strftime") else str(ev.start)[:10]
        if ev.description:
            out[day] = ev.description
    return out


async def _write_event(hass: HomeAssistant, entity: str, day: date,
                       description: str, summary: str) -> None:
    await hass.services.async_call(
        "calendar", "create_event",
        {
            "entity_id": entity,
            "summary": summary,
            "description": description,
            "start_date": day.isoformat(),
            "end_date": (day + timedelta(days=1)).isoformat(),
        },
        blocking=True,
    )


def _copy_frontend(hass: HomeAssistant) -> None:
    """Copia i JS dentro custom_components/turni/ in /config/www/community/turni/."""
    src = Path(__file__).parent
    dst = Path(hass.config.path("www")) / WWW_DIR
    dst.mkdir(parents=True, exist_ok=True)
    for name in FRONT_FILES:
        s = src / name
        if s.exists():
            shutil.copy2(s, dst / name)
            _LOGGER.debug("Copiato %s in %s", name, dst)


class TurniGiorniView(HomeAssistantView):
    """Restituisce i turni del periodo richiesto."""

    url = "/api/turni/giorni"
    name = "api:turni:giorni"
    requires_auth = True

    async def get(self, request: web.Request) -> web.Response:
        hass: HomeAssistant = request.app["hass"]
        try:
            start = date.fromisoformat(request.query["start"])
            end = date.fromisoformat(request.query["end"])
        except (KeyError, ValueError):
            return self.json_message("start/end non validi", status_code=400)

        oggi = date.today()
        turni = await _calendar_events(hass, CAL_TURNI, start, end)
        storico = await _calendar_events(hass, CAL_STORICO, start, end)

        giorni: dict[str, dict] = {}
        cur = start
        while cur < end:
            k = cur.isoformat()
            frozen = cur < oggi and k in storico
            rec = _parse_rec(storico[k] if frozen else turni.get(k, ""))
            if rec:
                giorni[k] = {"codice": rec["codice"], "congelato": frozen, **{
                    kk: vv for kk, vv in rec.items() if kk != "codice"}}
            cur += timedelta(days=1)

        return self.json({"oggi": oggi.isoformat(), "giorni": giorni})


class TurniGiornoView(HomeAssistantView):
    """Salva il turno di un giorno (solo giorni non ancora congelati)."""

    url = "/api/turni/giorno"
    name = "api:turni:giorno"
    requires_auth = True

    async def post(self, request: web.Request) -> web.Response:
        hass: HomeAssistant = request.app["hass"]
        try:
            body = await request.json()
            day = date.fromisoformat(body["data"])
        except (ValueError, KeyError, TypeError):
            return self.json_message("data non valida", status_code=400)

        codice = str(body.get("codice", "")).strip().upper()
        if codice not in CODICI:
            return self.json_message("codice non riconosciuto", status_code=400)

        if day < date.today():
            storico = await _calendar_events(hass, CAL_STORICO, day, day + timedelta(days=1))
            if day.isoformat() in storico:
                return self.json_message("giornata passata, bloccata", status_code=409)

        rec: dict = {"codice": codice}
        if body.get("ore"):
            rec["ore"] = body["ore"]
        if body.get("extra"):
            rec["extra"] = body["extra"]

        k = day.isoformat()
        description = _build_description(rec)
        await _write_event(hass, CAL_TURNI, day, description, f"turno-{k}")
        return self.json({"ok": True, "data": k, "codice": codice})


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Registra le API HTTP, copia il frontend e carica card e popup."""
    hass.http.register_view(TurniGiorniView())
    hass.http.register_view(TurniGiornoView())
    await hass.async_add_executor_job(_copy_frontend, hass)
    add_extra_js_url(hass, CARD_URL)
    add_extra_js_url(hass, POPUP_URL)
    _LOGGER.info("Integrazione turni caricata")
    return True
