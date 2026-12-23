import io, re

STEP = """          git fetch origin main
          if ! git rebase origin/main; then
            git rebase --abort || true
            echo "::error::The snapshot conflicts with main. It was not published; it stays on transport-data and nothing was forced."
            exit 1
          fi
"""

for path in ['.github/workflows/transport-refresh.yml', '.github/workflows/transport-open-day.yml']:
    s = io.open(path, encoding='utf-8').read()
    old = """          git fetch origin main
          if ! git merge-base --is-ancestor origin/main HEAD; then
            echo "::warning::main moved during this run. The snapshot stays on transport-data for a person to merge."
            exit 0
          fi
"""
    if s.count(old) != 1:
        print(path, 'pattern not found', s.count(old))
        continue
    new = """          git fetch origin main
          # main moves while this runs, so the branch is rebased onto it and the snapshot is checked again on the tree
          # that is about to be pushed. Only a real conflict stops the run (23 Dec 2026: the old rule gave up whenever
          # main had moved, which is every night). Nothing is forced onto main.
          if ! git rebase origin/main; then
            git rebase --abort || true
            echo "::error::The snapshot conflicts with main. It was not published; it stays on transport-data and nothing was forced."
            exit 1
          fi
"""
    s = s.replace(old, new, 1)
    io.open(path, 'w', encoding='utf-8').write(s)
    print(path, 'patched')
