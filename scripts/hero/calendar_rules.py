"""The shop's year: which seasonal slide runs when. Floating dates are calculated, so it works every year.

mode "sale"  = shows only products that have a compare-at price in Shopify. No marked-down stock, no slide.
mode "theme" = shows in-stock products that match; makes no discount claim.
The first matching event of the day wins (IP days come before long seasons); "on-sale-now" fills the gaps.
`query` is where the button goes: {"sale": true}, {"maxPrice": 50} or {"q": "..."}.
"""
import datetime as dt

D = dt.date
LUNAR_NEW_YEAR = {2027: D(2027, 2, 6), 2028: D(2028, 1, 26), 2029: D(2029, 2, 13), 2030: D(2030, 2, 3),
                  2031: D(2031, 1, 23), 2032: D(2032, 2, 11), 2033: D(2033, 1, 31)}


def nth(y, m, weekday, n):
    d = D(y, m, 1)
    return d + dt.timedelta((weekday - d.weekday()) % 7 + 7 * (n - 1))


def easter(y):
    a, b, c = y % 19, y // 100, y % 100
    d, e = b // 4, b % 4
    g = (8 * b + 13) // 25
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    n = h + l - 7 * m + 114
    return D(y, n // 31, n % 31 + 1)


def year_events(y):
    day = dt.timedelta(1)
    bf = nth(y, 11, 3, 4) + day  # Black Friday
    victoria = D(y, 5, 24) - dt.timedelta(D(y, 5, 24).weekday())
    bc_day, labour, fathers = nth(y, 8, 0, 1), nth(y, 9, 0, 1), nth(y, 6, 6, 3)
    ea = easter(y)
    sale = {"sale": True}
    E = []

    def add(id_, start, end, mode, eyebrow, title, body, cta, query, match=None, max_price=None):
        E.append({"id": f"{id_}-{y}", "start": start.isoformat(), "end": end.isoformat(), "mode": mode,
                  "eyebrow": eyebrow, "title": title, "body": body, "cta": cta, "query": query,
                  "match": match, "max_price": max_price})

    # --- one-IP days first: short, and they win over long seasons
    add("pokemon-day", D(y, 2, 22), D(y, 2, 27), "theme", "Pokémon Day · Feb 27", "Build your partner.",
        "Snap-together Pokémon kits, in stock and no tools needed.", "Shop Pokémon", {"q": "pokemon"}, r"pok[eé]mon")
    add("miku-day", D(y, 3, 5), D(y, 3, 9), "theme", "Miku Day · 3/9", "It's 39 day.",
        "Hatsune Miku figures ready to come home.", "Shop Miku", {"q": "miku"}, r"hatsune miku|snow miku")
    add("gundam-day", D(y, 4, 2), D(y, 4, 8), "theme", "Gundam anniversary · Apr 7", "Since 1979.",
        "Mobile Suit Gundam first aired on April 7, 1979. Build the one that started it for you.",
        "Shop Gunpla", {"q": "gundam"}, r"\b(MG|RG|PG|HG|MGSD|ENTRY GRADE)\b.*GUNDAM")
    add("star-wars-day", D(y, 4, 30), D(y, 5, 4), "theme", "Star Wars Day · May 4", "May the 4th.",
        "Star Wars kits and figures, in stock.", "Shop Star Wars", {"q": "star wars"}, r"star wars|vehicle model")
    add("goku-day", D(y, 5, 6), D(y, 5, 9), "theme", "Goku Day · May 9", "Power up.",
        "Dragon Ball figures and kits, in stock.", "Shop Dragon Ball", {"q": "dragon ball"}, r"dragon ball")
    add("one-piece-day", D(y, 7, 18), D(y, 7, 22), "theme", "One Piece Day · Jul 22", "Join the crew.",
        "One Piece figures and kits, in stock.", "Shop One Piece", {"q": "one piece"}, r"one piece")
    add("miku-birthday", D(y, 8, 27), D(y, 8, 31), "theme", "Miku's birthday · Aug 31", "Happy birthday, Miku.",
        "Hatsune Miku figures ready to come home.", "Shop Miku", {"q": "miku"}, r"hatsune miku|snow miku")
    add("naruto-day", D(y, 10, 7), D(y, 10, 10), "theme", "Naruto's birthday · Oct 10", "Believe it.",
        "Naruto figures and goods, in stock.", "Shop Naruto", {"q": "naruto"}, r"naruto")
    add("godzilla-day", D(y, 11, 1), D(y, 11, 3), "theme", "Godzilla Day · Nov 3", "King of the shelf.",
        "Godzilla figures and kits, in stock.", "Shop Godzilla", {"q": "godzilla"}, r"godzi")

    # --- sales and seasons
    add("new-year", D(y, 1, 2), D(y, 1, 10), "theme", "New year", "New year, new build.",
        "Start with a kit that snaps together. No glue, no paint.", "Shop Gunpla", {"q": "entry grade"},
        r"ENTRY GRADE|\bHG\b")
    if y in LUNAR_NEW_YEAR:
        n = LUNAR_NEW_YEAR[y]
        add("lunar-new-year", n - 12 * day, n + 3 * day, "theme", "Lunar New Year", "A lucky red build.",
            "Red kits and figures to start the year.", "Shop Gunpla", {"q": "gundam"},
            r"sazabi|char'?s|\bred\b|lucky|sangoku")
    add("valentines", D(y, 2, 9), D(y, 2, 14), "theme", "Valentine's Day", "Better than roses.",
        "Small figures and plush that last longer than flowers.", "Shop figures", {"q": "nendoroid"},
        r"nendoroid|plush|sanrio|chiikawa", 110)
    add("spring-break", D(y, 3, 12), D(y, 3, 28), "theme", "Spring break", "Two weeks. One kit.",
        "First kits that kids can finish themselves.", "Shop beginner kits", {"q": "entry grade"},
        r"ENTRY GRADE|pok[eé]mon.*kit|QUICK", 45)
    add("easter", ea - 3 * day, ea + day, "sale", "Easter long weekend", "Long weekend deals.",
        "Marked-down kits and figures, while they last.", "Shop the sale", sale)
    add("victoria-day", victoria - 3 * day, victoria, "sale", "Victoria Day weekend", "Long weekend deals.",
        "Marked-down kits and figures, while they last.", "Shop the sale", sale)
    add("fathers-day", fathers - 10 * day, fathers, "theme", "Father's Day", "He had one as a kid.",
        "Master Grade and Real Grade kits worth clearing the table for.", "Shop Gunpla", {"q": "MG"},
        r"\b(MG|RG|PG|MGEX)\b")
    add("canada-day", D(y, 6, 27), D(y, 7, 1), "sale", "Canada Day", "Canada Day deals.",
        "Marked-down kits and figures, shipped across Canada.", "Shop the sale", sale)
    add("gunpla-birthday", D(y, 7, 8), D(y, 7, 17), "theme", "Gunpla anniversary · July 1980",
        "Snap-fit since 1980.", "The first Gunpla kit went on sale in July 1980. Pick your next one.",
        "Shop Gunpla", {"q": "gundam"}, r"\b(MG|RG|PG|HG|MGSD|ENTRY GRADE)\b.*GUNDAM")
    add("bc-day", bc_day - 3 * day, bc_day, "sale", "BC Day weekend", "Long weekend deals.",
        "Marked-down kits and figures, while they last.", "Shop the sale", sale)
    add("back-to-school", labour - 12 * day, labour, "theme", "Back to school", "Desk-size builds.",
        "Kits that fit on a desk and in a student budget.", "Shop beginner kits", {"q": "entry grade"},
        r"ENTRY GRADE|\bHG\b|\bSD\b", 40)
    add("halloween", D(y, 10, 17), D(y, 10, 31), "theme", "Halloween", "Monsters, boxed.",
        "Devils, kaiju and things that live in the dark.", "Shop figures", {"q": "godzilla"},
        r"chainsaw|godzilla|berserk|evangelion|silent hill|ghoul")
    add("black-friday", bf - 4 * day, bf + 3 * day, "sale", "Black Friday – Cyber Monday", "Black Friday.",
        "Every marked-down kit and figure in one place.", "Shop the sale", sale)
    add("gift-season", bf + 4 * day, D(y, 12, 17), "theme", "Holiday gifts", "Gifts under $50.",
        "Kits and figures that are easy to wrap.", "Shop under $50", {"maxPrice": 50}, None, 50)
    add("boxing-early", D(y, 12, 18), D(y, 12, 23), "sale", "Early Boxing Week", "Boxing Week, early.",
        "Marked-down kits and figures you can order today.", "Shop the sale", sale)
    add("boxing-week", D(y, 12, 24), D(y, 12, 31), "sale", "Boxing Week", "Boxing Week.",
        "Marked-down kits and figures, while they last.", "Shop the sale", sale)
    add("new-years-day", D(y, 1, 1), D(y, 1, 1), "sale", "New Year's Day", "New Year's Day deals.",
        "Marked-down kits and figures, while they last.", "Shop the sale", sale)
    return E


def events_for(today, ahead=3):
    """Today's event plus any that starts in the next `ahead` days, so a failed run never misses a start."""
    out = []
    for offset in range(ahead + 1):
        d = (today + dt.timedelta(offset)).isoformat()
        ev = next((e for e in year_events(int(d[:4])) if e["start"] <= d <= e["end"]), None)
        if ev is None:
            ev = {"id": "on-sale-now", "start": today.isoformat(),
                  "end": (today + dt.timedelta(10)).isoformat(), "mode": "sale", "eyebrow": "On sale now",
                  "title": "Marked down this week.", "body": "Kits and figures with a lower price, while they last.",
                  "cta": "Shop the sale", "query": {"sale": True}, "match": None, "max_price": None}
        if all(x["id"] != ev["id"] for x in out):
            out.append(ev)
    return out


if __name__ == "__main__":
    d = D.today()
    last = None
    for i in range(366):
        e = events_for(d + dt.timedelta(i), 0)[0]
        if e["id"] != last:
            print(d + dt.timedelta(i), e["id"], e["mode"])
            last = e["id"]
