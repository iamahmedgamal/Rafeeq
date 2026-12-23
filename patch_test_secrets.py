import glob, io, re

files = glob.glob('tests/accountDeletion*.test.mjs') + ['tests/deletionQueue.test.mjs']
for f in files:
    s = io.open(f, encoding='utf-8').read()
    before = s
    s = s.replace("cronSecret: () => 'secret'", "cronSecret: () => 'secret-0123456789abcdef'")
    s = s.replace("cronSecret:()=>'secret'", "cronSecret:()=>'secret-0123456789abcdef'")
    s = s.replace("'Bearer secret'", "'Bearer secret-0123456789abcdef'")
    s = s.replace("Bearer secret`", "Bearer secret-0123456789abcdef`")
    if s != before:
        io.open(f, 'w', encoding='utf-8').write(s)
        print('patched', f)
