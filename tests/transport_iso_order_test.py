"""The read times published beside the transport rows, and which of two is earlier.

Two shapes reach this file: the refreshes write %z ("+0200"), and a hand-assembled baseline
may write "+02:00" or "Z". On Python 3.10 datetime.fromisoformat accepts only the colon form,
so the comparison used to fall back to text for every real value - and text order is not time
order: 2026-12-19T06:00:00Z is 08:00+02, i.e. LATER than 2026-12-19T07:15:29+0200, while as
text it sorts first. The set's fetchedAtIso would then name a time that is not the earliest,
which is exactly what the «آخر تحديث» badge shows a person.
"""
import importlib.util
import pathlib
import sys
import unittest

# Importing the builder must not leave recipes/__pycache__ behind: the builder's own guard stops
# the build on any changed path outside src/data/ and tests/, so a byte-code cache from a test run
# would look like a stray file and block the next set.
sys.dont_write_bytecode = True

SPEC = importlib.util.spec_from_file_location(
    'transport_builder', pathlib.Path(__file__).parents[1] / 'recipes' / 'daily_transport_set.py')
builder = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(builder)


class EarliestIsoTests(unittest.TestCase):
    def test_z_and_offset_are_compared_as_instants(self):
        # 06:00Z is 08:00+02, so the +0200 value at 07:15 is the earlier one. Text order says otherwise.
        self.assertEqual(
            builder.earliest_iso(['2026-12-19T06:00:00Z', '2026-12-19T07:15:29+0200']),
            '2026-12-19T07:15:29+0200')

    def test_same_shape_orders_by_time(self):
        self.assertEqual(
            builder.earliest_iso(['2026-12-19T07:15:29+0200', '2026-12-19T10:13:37+0200']),
            '2026-12-19T07:15:29+0200')

    def test_colon_and_z_mixed(self):
        # 10:00+02 is 08:00Z, earlier than 09:00Z.
        self.assertEqual(
            builder.earliest_iso(['2026-12-19T10:00:00+02:00', '2026-12-19T09:00:00Z']),
            '2026-12-19T10:00:00+02:00')

    def test_no_recorded_time_is_empty(self):
        self.assertEqual(builder.earliest_iso(['', None]), '')

    def test_unparseable_falls_back_to_text_instead_of_raising(self):
        self.assertEqual(
            builder.earliest_iso(['19/12/2026 07:15', '2026-12-19T10:13:37+0200']),
            '19/12/2026 07:15')


class ReadTimeShapeTests(unittest.TestCase):
    def test_a_real_timestamp_passes_through(self):
        doc = {'readAt': '2026-12-19T07:15:29+0200'}
        self.assertEqual(builder.read_iso_of(doc, 'go-bus'), '2026-12-19T07:15:29+0200')

    def test_no_read_at_publishes_nothing(self):
        self.assertEqual(builder.read_iso_of({}, 'go-bus'), '')

    def test_a_non_timestamp_publishes_nothing(self):
        # A field called Iso carrying "19/12/2026 10:13" says "here is the time" and lies.
        self.assertEqual(builder.read_iso_of({'readAt': '19/12/2026 10:13'}, 'go-bus'), '')

    def test_a_time_without_a_zone_is_not_an_instant(self):
        self.assertEqual(builder.read_iso_of({'readAt': '2026-12-19T07:15:29'}, 'go-bus'), '')


if __name__ == '__main__':
    unittest.main()
