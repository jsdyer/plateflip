from pathlib import Path
from collections import Counter
import unittest
import sys
import json
sys.path.insert(0,str(Path(__file__).resolve().parents[1] / 'scripts'))
from collect import convert, read_rows, ROOT

class EditionTests(unittest.TestCase):
    def test_rows(self):
        d=json.loads((ROOT/'web/food.json').read_text())
        self.assertEqual(d['source'],json.loads((ROOT/'source.json').read_text()))
        rows=[p for t in d['series'].values() for p in t['years'].values()]
        self.assertEqual(sorted(x[1] for x in rows),list(range(2,35145)))
        self.assertEqual(Counter(x[0] if isinstance(x[0],str) else '' for x in rows),d['source']['status'])
        self.assertEqual(sum('p' in x[2]for x in rows),24)
        self.assertEqual(sum(isinstance(x[0],float) and x[0]<0 for x in rows),3)
        self.assertEqual(len(d['series']),576)
        self.assertIn('broccoli',d['notes']['28'])
        with self.assertRaises(ValueError):convert(b'junk',d['source'])

    def test_order_and_incomplete(self):
        source=dict(start=2024,end=2025,rows=2,series=1,labels=1,status={'':2})
        row={'REF_DATE':'2025','COORDINATE':'1.1.3','VECTOR':'v1234','GEO':'Canada','SCALAR_FACTOR':'units',
             'Commodity':'A new food','Food categories':'Food available','UOM':'Litres per person, per year',
             'STATUS':'','VALUE':'1.00','SYMBOL':'','TERMINATED':''}
        other={**row,'REF_DATE':'2024','VALUE':'0.00'}
        for seq in [[row,other],[other,row]]:
            self.assertEqual(read_rows(seq,source,{})['v1234']['years'][2024][0],0)
        for seq in [[row],[row,row],[other,{**row,'VALUE':''}]]:
            with self.assertRaises(ValueError):read_rows(seq,source,{})
