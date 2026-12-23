import io

for path, cron in [('.github/workflows/transport-daily.yml', "'30 0 * * *'"),
                   ('.github/workflows/transport-open-day.yml', "'1 22 * * *'")]:
    s = io.open(path, encoding='utf-8').read()
    old = f"on:\n  schedule:\n    - cron: {cron}\n  workflow_dispatch:\n"
    assert s.count(old) == 1, (path, s.count(old))
    new = ("on:\n"
           "  # No schedule: this repo's scheduler delivers hours late. The 00:30 UTC run of 23 December 2026 arrived at\n"
           "  # 06:24 UTC - five hours and fifty-four minutes late - which put the day's data on the site around 10:00 Cairo,\n"
           "  # after people had opened the app. The dispatch is now made on time from outside (a wake at 00:35Z and 22:35Z\n"
           "  # that runs this workflow by workflow_dispatch), so a delayed schedule would only add a duplicate run for the\n"
           "  # same night. workflow_dispatch stays: it is how the dispatch arrives.\n"
           "  workflow_dispatch:\n")
    io.open(path, 'w', encoding='utf-8').write(s.replace(old, new, 1))
    print(path, 'schedule removed')
