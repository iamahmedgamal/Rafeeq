# r58 clean-checkout correction

The private r57 run45062445648 failed the existing website guide test because the clean checkout lacked generated guide pages for Cairo/Giza civil-registration mall centers, traffic units and passport offices. All three already existed in the local generated source. The archive inherited an older explicit file manifest and did not add them.

r58 adds those exact generated pages, not new service data or a weakened test. All source directories are reconciled against the archive, excluding runtime logs and Python bytecode only. Tests run in the isolated worktree before build/generation. The three mobile guide pages were rendered and inspected for readable layout, complete caveats, withheld unverified fees and source links.

The prior run produced no APK and is not native evidence. The next private candidate must run all gates on the corrected exact commit. Main and published Firebase rules remain unchanged until their separate launch gates pass.
