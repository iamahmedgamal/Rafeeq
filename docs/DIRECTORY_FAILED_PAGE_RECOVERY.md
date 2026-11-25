# Directory failed-page recovery, local candidate

26 November 2026, after production b1f50e0. Schools, family guidance and the shared transit/intercity directory reader retain loaded rows and search while a later read is loading or fails. Failed first load still does not show an empty-catalog success. An explicit retry repeats failed append or first-page mode without advancing cursor on failure. Successful refresh starts from the first page. Failed refresh keeps the prior rows visible as stale context.

Retained-row edit/remove and append controls are disabled until read success. The failed-read notice says stored rows are not proof of current server state. Existing exact-lookup/history/create paths keep their own separately guarded reads/transactions. No production queries, owner-record actions, transport data changes or source certification.

Actual component offline proof in harness-local/directory-retry-build.mjs and directory-retry-proof.py: each school/family/transit/intercity mode first-read failure→retry100; append failure retains100/search, locks loaded-row actions; exact retry uses cursor r099 and ends135; refresh failure retains135; retry refresh uses null cursor and resets100. Mock write transport throws. This is behavioral UI proof with deterministic fake read source, not provider/API/current production acceptance. Existing full regression tests pass separately. Three source-routing tests supplement behavior proof, not replace it.

At320px inspectable notice, retry, search, loaded count and disabled row actions fit without horizontal overflow. Dataset remains100-row pages with101lookahead, ID ordering and loaded-only search. It is not snapshot isolation for concurrently changing collections. Whole-row B1/B2 completion and score are unchanged.
