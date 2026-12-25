#!/usr/bin/env python3
"""Offline inventory projection only. Hosted artifact/404 proof is a separate delivery gate."""
import fnmatch
from pathlib import Path, PurePosixPath
import subprocess
import unittest
import yaml
ROOT=Path(__file__).resolve().parents[2]
def excluded(path,rules):
    for rule in rules:
        if not any(x in rule for x in '*?['):
            if path==rule or path.startswith(rule+'/'): return True
        elif fnmatch.fnmatchcase(path,rule) or (rule.startswith('**/') and fnmatch.fnmatchcase(path,rule[3:])):
            return True
    return False
def verify(paths,config):
    rules=config['exclude']
    assert isinstance(rules,list) and len(rules)==len(set(rules)) and all(isinstance(x,str) for x in rules)
    assert not config.get('include'), 'do not re-include excluded private source'
    roots=('reviews','tests','scripts','backend','supabase','migration-reference','docs')
    denied=[p for p in paths if p.split('/')[0] in roots or p.endswith(('.test.js','.test.mjs','.test.cjs','.source')) or p in ('AGENTS.md','WORK_HANDOFF.md','CP156-PREVIEW-HANDOFF.md','owner-private-recharge-held.mjs','download/canonical-role-pay-fixture.json')]
    leaked=[p for p in denied if not excluded(p,rules)]
    assert not leaked, 'unexcluded internal paths: '+str(leaked)
    # Prefix exclusions ensure even future files not in current Git inventory are held.
    for p in ('reviews/new/index.html','tests/new/fixture.json','backend/new.sql','supabase/new.sql','docs/future.md','download/new/test.test.mjs','future.source','download/new/old.source','owner-private-recharge-held.mjs'):
        assert excluded(p,rules), 'future path not excluded: '+p
    required={'index.html','app.js','styles.css','login-preferences.js','panel-read.js','favicon-32.png','favicon-192.png','download/index.html','download/app.js','download/landing.css','download/styles.css','download/policy-hub.mjs','download/legal-documents-manifest.json','download/invite/index.html','download/invite/invite.mjs','download/staging-invite/index.html','owner-private-mp3-test.mjs','shared-room-music-test.mjs'}
    required.update(p for p in paths if p.startswith(('download/policies/','download/assets/','download/data/','assets/','media/')) and not p.endswith(('.test.js','.test.mjs','.test.cjs','.source')))
    assert all(p in paths for p in required), 'missing expected release file'
    lost=[p for p in sorted(required) if excluded(p,rules)]
    assert not lost, 'release dependencies incorrectly excluded: '+str(lost)
    return len(paths),len(denied),len(required)
class PackagingTest(unittest.TestCase):
    def test_exact_tree_projection(self):
        cfg=yaml.safe_load((ROOT/'_config.yml').read_text())
        names=subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode().split('\0')
        counts=verify(set(filter(None,names)),cfg)
        print('Offline branch inventory projection:',counts)
    def test_glob_and_prefix(self):
        config={'exclude':['reviews','**/*.source','*.test.mjs','**/*.test.mjs']}
        for p in ('reviews/a/index.html','root.test.mjs','download/invite/a.test.mjs','archive.source','download/old/archive.source'):
            self.assertTrue(excluded(p,config['exclude']))
        for p in ('index.html','app.js','download/index.html','owner-private-mp3-test.mjs'):
            self.assertFalse(excluded(p,config['exclude']))
if __name__=='__main__':unittest.main()
