"""Word search for the helper's search tools. Pure Python: the ERP side runs the queries.

Staff type words in any order ("dio rear brake shoe") while ERP names keep their own order
("06430-KWP-900 - SHOE SET BRAKE - DIO"), so a phrase search alone finds nothing. Item names also shorten the
models (PUL-150, DIS125) and spell some part words their own way (PULLY, YORK), so a word is looked for in every
form it has there.
"""
from __future__ import annotations

import re

FILLER = {"THE", "AND", "FOR", "OF", "A", "AN", "EKA", "EKE", "EKAK", "EWA", "WALA", "WALATA", "KIYADA", "KEEYADA",
          "MILA", "STOCK", "STOK", "PRICE", "THIYENA", "THIYENAWADA", "MONAWADA"}
MAX_WORDS = 5

# Written as one word or as two: looked for as two, which finds both.
_JOINED = {"HEADLIGHT": ("HEAD", "LIGHT"), "HEADLAMP": ("HEAD", "LIGHT"), "TAILLIGHT": ("TAIL", "LIGHT"),
           "TAILLAMP": ("TAIL", "LIGHT"), "AIRFILTER": ("AIR", "FILTER"), "OILFILTER": ("OIL", "FILTER"),
           "SPARKPLUG": ("SPARK", "PLUG"), "SIDESTAND": ("SIDE", "STAND"), "BRAKESHOE": ("BRAKE", "SHOE"),
           "BRAKEPAD": ("BRAKE", "PAD")}
_TYPED_WRONG = {"BREK": "BRAKE", "BRAK": "BRAKE", "BREAK": "BRAKE", "SPROKET": "SPROCKET", "HELMAT": "HELMET"}
_SPEEDOMETER = re.compile(r"\bSP(?:EE|E|I)DO?[\s-]*MET[EO]R\b", re.I)   # speed meter, speedo meter, spido meter

# How Item names write a word, from the names of a motorbike shop's parts. First the
# spellings, found anywhere in a name; then the short forms, which count only as a word of their own ("PUL" in
# PUL-150, PUL135 and PUL UG3, not in PULLY).
_FORMS: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (("PULSAR", "PULSER"), ("PUL",)),
    (("DISCOVER",), ("DISCO", "DIS")),
    (("PLATINA",), ("PLATI", "PLAT", "PLT")),
    (("SPLENDOR", "SPLENDER"), ("SPL",)),
    (("GLAMOUR", "GLAMOR"), ("GLAM",)),
    (("ACTIVA",), ("ACT",)),
    (("APACHE", "APACHI"), ()),
    (("NTORQ", "N-TORQ", "N TORQ", "NTORK", "N-TORK"), ()),
    (("HORNET", "HONERT"), ()),
    (("FASCINO", "FASINO"), ()),
    (("PULLEY", "PULLY"), ()),
    (("COWLING", "COULING"), ()),
    (("PANEL", "PANAL"), ()),
    (("SPROCKET", "SPOCKET"), ()),
    (("LEVER", "LIVER"), ()),
    (("YOKE", "YORK"), ()),
    (("CLUTCH", "CLUCH"), ("CLU",)),
    (("VARIATOR", "VERIATOR"), ()),
    (("CHOKE", "CHOCK"), ()),
    (("CARBURETOR", "CARBURETTOR", "CABULATOR"), ("CARB",)),
    (("ACCELERATOR", "ACCELARATOR", "THROTTLE"), ("ACC",)),
    (("FILTER", "AIR CLEANER"), ()),
    (("ELEMENT", "ELIMENT"), ()),
    (("SIGNAL", "INDICATOR", "WINKER"), ()),
    (("AXLE", "AXEL"), ()),
    (("GREY", "GRAY"), ()),
    (("MUDGUARD", "MUD GUARD", "FENDER"), ()),
    (("FRONT",), ("FR",)),
    (("REAR",), ("RR",)),
    (("SPEEDOMETER", "SPEED", "METER CABLE"), ()),
)
_GROUP = {form: group for group in _FORMS for form in group[0] + group[1]}

# A model or a grade and its number: CT100 is also CT-100 and CT 100, 10W30 is 10W-30 and 10W/30, 12V35W is 12V 35W.
_WITH_NUMBER = re.compile(r"(\d{0,2}[A-Z]{1,6})(\d{2,4}[A-Z]{0,2})")


_AFTER_MARKET = re.compile(r"\b(?:after[\s-]*market|(?:non|not)[\s-]*(?:genuine|original))\b", re.IGNORECASE)
_ORIGINAL = re.compile(r"\b(?:genuine|genuin|original|orginal|orignal)\b", re.IGNORECASE)


def said_make(text) -> tuple[str, bool | None]:
    """(the text without the words that say which kind of part is meant, True for the maker's own ("original"), False
    for an after market one, None when neither or both were said)."""
    rest = _AFTER_MARKET.sub(" ", str(text or ""))
    words = _ORIGINAL.sub(" ", rest)
    original, after_market = words != rest, rest != str(text or "")
    return " ".join(words.split()) if original or after_market else str(text or ""), (
        original if original != after_market else None)


def search_words(text, max_words: int = MAX_WORDS) -> list[str]:
    """The words worth searching for, in the order typed, upper case, without filler, at most max_words."""
    out: list[str] = []
    for typed in re.findall(r"[A-Za-z0-9]+", _SPEEDOMETER.sub("SPEEDOMETER", str(text or ""))):
        typed = typed.upper()
        model = re.fullmatch(r"([A-Z]+)(\d{2,4})", typed)
        if model and model[1] in _GROUP:   # PULSAR150: the model has other spellings, so it is a word of its own
            words = (model[1], model[2])
        else:
            words = _JOINED.get(typed) or (_TYPED_WRONG.get(typed, typed),)
        for word in words:
            if len(word) >= 2 and word not in FILLER and word not in out:
                out.append(word)
    return out[:max_words]


def _forms_of(word: str) -> tuple[tuple[str, ...], tuple[str, ...]]:
    """(the forms that count anywhere in a name, the short ones that count only as a word of their own)"""
    word = str(word or "").upper()
    if word in _GROUP:
        return _GROUP[word]
    model = _WITH_NUMBER.fullmatch(word)
    return ((word, *(f"{model[1]}{between}{model[2]}" for between in "- /")) if model else (word,)), ()


def spellings(word: str) -> tuple[str, ...]:
    """Every way Item names write this word; a word with one spelling comes back alone."""
    anywhere, short = _forms_of(word)
    return anywhere + short


def has_word(name, word: str) -> bool:
    """True when an Item name holds the word in one of its forms."""
    name = str(name or "").upper()
    anywhere, short = _forms_of(word)
    return any(form in name for form in anywhere) or any(
        re.search(rf"(?<![A-Z0-9]){re.escape(form)}(?![A-Z])", name) for form in short)


# After the word asked for, one of these says that the Item is a part or an accessory of the thing and not the
# thing itself: HELMET LOCK, HALF HELMET VISOR, BATTERY TERMINAL, OIL SEAL.
_PIECES = frozenset("VISOR GLASS LOCK STRAP CLIP HOOK SCREW BOLT NUT STICKER BAG COVER BOX HOLDER BRACKET STAY CABLE "
                    "WIRE TERMINAL VALVE TUBE SEAL FILTER PUMP PIPE HOSE GAUGE COOLER RING GASKET SPRING RUBBER SWITCH "
                    "PIN BULB".split())
_STILL_WHOLE = frozenset({"WITH", "WITHOUT", "NO", "DUAL", "DOUBLE"})   # HELMET WITH VISOR, HALF HELMET (WITHOUT VISOR)


def is_a_piece(name, asked: list[str]) -> bool:
    """True for "HELMET LOCK" when HELMET was asked for, not when the lock was, and not for "HELMET WITH VISOR" or
    "VISOR HELMET"."""
    wanted = {form for word in asked for form in spellings(word)}
    name_words = re.findall(r"[A-Z]+", str(name or "").upper())
    places = [n for n, word in enumerate(name_words) if word in wanted]
    if not places:
        return False
    return any(word in _PIECES and word not in wanted and name_words[n - 1] not in _STILL_WHOLE
               for n, word in enumerate(name_words) if n > places[0])


def like_patterns(word: str) -> list[str]:
    """SQL LIKE patterns that find every name has_word() accepts for this word. A short form also brings a few
    names that only look like it, so the rows are checked with has_word() afterwards."""
    anywhere, short = _forms_of(word)
    return [f"%{form}%" for form in anywhere] + [f"%{form}{end}" for form in short for end in _AFTER_SHORT]


_AFTER_SHORT = ("",) + tuple(f"{ch}%" for ch in " -/(.,&+:;)*0123456789")


def word_sets(words: list[str]) -> list[list[str]]:
    """All the words first, then (for three words or more) each set that leaves one word out, so one extra or
    misspelt word ("rear", "brek") does not hide the record. Never fewer than two words in a set."""
    sets = [list(words)] if len(words) >= 2 else []
    if len(words) >= 3:
        for skip in range(len(words) - 1, -1, -1):
            sets.append([w for i, w in enumerate(words) if i != skip])
    return sets
