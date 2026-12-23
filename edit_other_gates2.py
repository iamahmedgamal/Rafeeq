import io, re

NEW = """          git fetch origin main
          # main moves while this runs, so the branch is rebased onto it and the snapshot is checked again on the tree
          # that is about to be pushed. Only a real conflict stops the run (23 Dec 2026: the old rule gave up whenever
          # main had moved, which is every night). Nothing is forced onto main.
          if ! git rebase origin/main; then
            git rebase --abort || true
            echo "::error::The snapshot conflicts with main. It was not published; it stays on transport-data and nothing was forced."
            exit 1
          fi
          node scripts/check-transport-snapshot.mjs --against origin/main
"""

pat = re.compile(
    r"          git fetch origin main\n"
    r"          if ! git merge-base --is-ancestor origin/main HEAD; then\n"
    r"(?:.*\n)*?"
    r"          fi\n"
)

for path in ['.github/workflows/transport-refresh.yml', '.github/workflows/transport-open-day.yml']:
    s = io.open(path, encoding='utf-8').read()
    s2, n = pat.subn(NEW, s, count=1)
    if n != 1:
        print(path, 'no match')
        continue
    io.open(path, 'w', encoding='utf-8').write(s2)
    print(path, 'patched')
