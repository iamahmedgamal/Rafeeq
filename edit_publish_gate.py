import io

p = '.github/workflows/transport-daily.yml'
s = io.open(p, encoding='utf-8').read()

old = """      - name: Publish to main
        # Reached only when every earlier step exited 0, and the check is one of them. main is moved forward, never
        # forced: if a person pushed while this run was reading, the run stops and leaves its snapshot on
        # transport-data for a human merge instead of overwriting that person's work.
        if: steps.snapshot.outputs.changed == 'true'
        run: |
          set -euo pipefail
          git fetch origin main
          if ! git merge-base --is-ancestor origin/main HEAD; then
            echo "::warning::main moved during this run. The snapshot stays on transport-data for a person to merge."
            exit 0
          fi
          git push origin HEAD:main
          echo "::notice::Published to main; the site deploys from there."
"""

new = """      - name: Publish to main
        # Reached only when every earlier step exited 0, and the check is one of them.
        #
        # main moves while this run reads - the read is about ninety minutes and main takes a commit every few minutes -
        # so the snapshot is rebased onto whatever main is now, the snapshot check is run again on the rebased tree, and
        # only then is it pushed. The old rule gave up as soon as main had moved, which is every night: on 23 December
        # main took ten commits during one run, 24 December's data sat on transport-data, and the site kept yesterday.
        # A gate that stops on movement is not a safety net, it is a nightly outage.
        #
        # Nothing is ever forced onto main. A real conflict is the one thing that stops the run: it aborts the rebase,
        # leaves the snapshot on transport-data, and fails loudly.
        if: steps.snapshot.outputs.changed == 'true'
        run: |
          set -euo pipefail
          git fetch origin main
          if ! git rebase origin/main; then
            git rebase --abort || true
            echo "::error::The snapshot conflicts with main. It was not published; it stays on transport-data and nothing was forced."
            exit 1
          fi
          # The check runs again after the rebase, because the tree that gets pushed is not the tree that was checked.
          node scripts/check-transport-snapshot.mjs --against origin/main
          git push origin HEAD:main
          echo "::notice::Published to main; the site deploys from there."
"""

assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('patched')
