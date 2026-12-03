# Local simulation only, using preinstalled PyYAML. No new repository dependency.
import unittest
import yaml

GROUP = "w06-viewport-${{ github.event.issue.number && format('issue-{0}', github.event.issue.number) || github.event.pull_request.number || format('dispatch-{0}', github.run_id) }}"
CANCEL = "${{ github.event_name == 'pull_request' }}"
class UniqueLoader(yaml.BaseLoader):
    pass

def unique_mapping(loader, node):
    result = {}
    for key, value in node.value:
        k = loader.construct_object(key)
        if k in result:
            raise ValueError('duplicate key')
        result[k] = loader.construct_object(value)
    return result
UniqueLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, unique_mapping)

def verified(text):
    try:
        d = yaml.load(text, Loader=UniqueLoader)
        c = d['concurrency']; e = d['on']
        return (c['group'] == GROUP and c['cancel-in-progress'] == CANCEL
                and set(e) == {'issues','pull_request','workflow_dispatch'}
                and e['issues']['types'] == ['opened'])
    except (yaml.YAMLError, ValueError, KeyError, TypeError, AttributeError):
        return False

BASE = f'''on:
  issues:
    types: [opened]
  pull_request:
  workflow_dispatch:
concurrency:
  group: "{GROUP}"
  cancel-in-progress: "{CANCEL}"
'''
class Tests(unittest.TestCase):
    def test_original(self): self.assertTrue(verified(BASE))
    def test_reordered(self):
        self.assertTrue(verified(BASE.replace(f'  group: "{GROUP}"\n  cancel-in-progress: "{CANCEL}"', f'  cancel-in-progress: "{CANCEL}"\n  group: "{GROUP}"')))
    def test_comment(self): self.assertTrue(verified(BASE.replace('  group:', '  # independent event lanes\n  group:')))
    def test_indent(self): self.assertTrue(verified(BASE.replace('  group:', '    group:').replace('  cancel-in-progress:', '    cancel-in-progress:')))
    def test_missing_issue(self): self.assertFalse(verified(BASE.replace('  issues:\n    types: [opened]\n','')))
    def test_wrong_cancel(self): self.assertFalse(verified(BASE.replace(CANCEL,'true')))
    def test_wrong_group(self): self.assertFalse(verified(BASE.replace(GROUP,'shared-global')))
    def test_unexpected_push(self): self.assertFalse(verified(BASE.replace('  pull_request:', '  push:\n  pull_request:')))
    def test_duplicate_key(self): self.assertFalse(verified(BASE+f'  group: "{GROUP}"\n'))
    def test_wrong_event(self): self.assertFalse(verified(BASE.replace('[opened]','[labeled]')))
if __name__ == '__main__': unittest.main(verbosity=2)
