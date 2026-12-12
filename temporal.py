"""Calendar tether; never a fixed-day approximation."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
import calendar


def tether(now=None, zone='America/New_York'):
    tz = ZoneInfo(zone)
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError('Present time must identify an instant')
    present = now.astimezone(tz)
    year = present.year + 2
    day = min(present.day, calendar.monthrange(year, present.month)[1])
    wall = present.replace(tzinfo=None, year=year, day=day)
    adjustments = []
    if day != present.day:
        adjustments.append('Leap day clamped to February 28')
    early = wall.replace(tzinfo=tz, fold=0)
    late = wall.replace(tzinfo=tz, fold=1)
    roundtrip = early.astimezone(timezone.utc).astimezone(tz)
    if roundtrip.replace(tzinfo=None) != wall:
        future = roundtrip
        adjustments.append('Nonexistent local time shifted forward by DST gap')
    else:
        future = early
        if early.utcoffset() != late.utcoffset():
            adjustments.append('Ambiguous local time resolved to earlier instant')
    return dict(present=present.isoformat(), future=future.isoformat(), zone=zone,
                adjustments=adjustments, horizon='Two calendar years')
