#!/bin/bash
# tools/tour.sh <views json> <ride 0/1> ids... : one sheet per call, short text
V="$1"; R="$2"; shift 2; F=""; for i in "$@"; do timeout 280 node tools/level.mjs $i shots/t-$i "$V" "$([ $R = 1 ] && echo 1)" 960x540 2>&1 | grep -v -i "proxy\|connect_rej\|allowed\|README\|host" | python3 -c "
import sys,re,json
for l in sys.stdin:
  if l.startswith('ride'):
    h,j=l.split('{',1); d=json.loads('{'+j); print('  ',h[5:],d.get('outcome'),str(d.get('pct'))+'%',d.get('t'),'s score',d.get('score'),'falls',d.get('falls'),'air',d.get('air'),'mph',d.get('mph'),' '.join(d.get('bails',[])[:7])) if 'pct' in d else print('  NAN',d)
  else: print('$i',l.strip()[:330])"; for f in shots/t-$i-[0-9].jpg; do F="$F $f"; done; done
python3 tools/sheet.py shots/tour.jpg $F
