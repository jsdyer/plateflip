"""Import a reviewed Statistics Canada edition. No network during a site build."""
import argparse
from collections import Counter
import csv
import hashlib
from io import BytesIO, StringIO
import json
from pathlib import Path
import re
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
MODES = ['Food available', 'Food available adjusted for losses']
UNITS = {'Kilograms per person, per year': 'kg', 'Litres per person, per year': 'L'}


def read_rows(rows, source, notes):
    output, flags = {}, Counter()
    for number, r in enumerate(rows, 2):
        year, vector = int(r['REF_DATE']), r['VECTOR']
        ident = r['COORDINATE'].split('.')[-1]
        if (r['GEO'] != 'Canada' or r['SCALAR_FACTOR'] != 'units' or
                not source['start'] <= year <= source['end'] or
                not re.fullmatch(r'v\d+', vector) or not r['Commodity'].strip()):
            raise ValueError(f'Unexpected record at {number}')
        base = dict(name=r['Commodity'], mode=MODES.index(r['Food categories']),
                    unit=UNITS[r['UOM']], notes=notes.get(ident, []))
        item = output.setdefault(vector, {**base, 'years': {}})
        if any(item[k] != v for k, v in base.items()) or year in item['years']:
            raise ValueError(f'Conflicting series or duplicate at {number}')
        value, status = r['VALUE'], r['STATUS']
        flags[status] += 1
        if (status not in source['status'] or bool(value) == bool(status)
                or (value and not re.fullmatch(r'-?\d+\.\d{2}', value))
                or r['SYMBOL'] not in ('', 'p') or r['TERMINATED'] not in ('', 't')):
            raise ValueError(f'Review symbol or number on row {number}')
        item['years'][year] = [float(value) if value else status, number, r['SYMBOL'] + r['TERMINATED']]
    if (len(output) != source['series'] or sum(flags.values()) != source['rows']
            or len({s['name'] for s in output.values()}) != source['labels']
            or flags != source['status']):
        raise ValueError('Coverage differs from the reviewed edition')
    return dict(sorted(output.items()))


def convert(blob, source):
    if hashlib.sha256(blob).hexdigest() != source['sha256']:
        raise ValueError('Archive changed. Review before replacing this edition.')
    with ZipFile(BytesIO(blob)) as z:
        meta = z.read('32100054_MetaData.csv').decode('utf-8-sig')
        notes = {r[3]: r[6].split(';') for r in csv.reader(StringIO(meta))
                 if len(r) >= 7 and r[0] == '3' and r[6]}
        # The text of these notes contains unescaped quotation marks.
        definitions = dict(re.findall(r'^(\d+),"(.*)"\r?$', meta.split('"Note ID",Note')[1], re.M))
        rows = csv.DictReader(StringIO(z.read('32100054.csv').decode('utf-8-sig')))
        series = read_rows(rows, source, notes)
        for entry in series.values():
            if not all(i in definitions for i in entry['notes']):
                raise ValueError('Missing note')
    return {'source': source, 'modes': MODES, 'notes': definitions, 'series': series}


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--archive', type=Path)
    p.add_argument('--out', type=Path, required=True)
    args = p.parse_args()
    spec = json.loads((ROOT / 'source.json').read_text())
    raw = args.archive.read_bytes() if args.archive else urlopen(spec['url'], timeout=50).read()
    payload = convert(raw, spec)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n')
