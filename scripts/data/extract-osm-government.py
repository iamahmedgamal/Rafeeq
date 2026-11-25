#!/usr/bin/env python3
"""Offline ODbL review candidates. Requires pyosmium, never calls a service or publishes."""
import argparse,hashlib,json,math,pathlib
import osmium
ALLOWED=('name','name:ar','name:en','government','addr:city','addr:street','addr:housenumber','opening_hours','website','contact:website')
SOURCE='https://download.geofabrik.de/africa/egypt.html'
LICENSE='https://www.openstreetmap.org/copyright'
class Candidates(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.rows=[];self.polygon_count=0;self.unnamed=0
 def accept(self,element,kind):
  tags=dict(element.tags)
  if tags.get('office')!='government':return
  if kind!='node':self.polygon_count+=1;return
  if not element.location.valid():return
  lat,lon=element.location.lat,element.location.lon
  if not math.isfinite(lat) or not math.isfinite(lon) or not(21.5<=lat<=32 and 24.5<=lon<=37.5):return
  name=tags.get('name:ar')or tags.get('name')or tags.get('name:en')
  if not name:self.unnamed+=1;return
  selected={k:tags[k] for k in ALLOWED if isinstance(tags.get(k),str) and len(tags[k])<=1000}
  self.rows.append({'sourceId':f'osm:{kind}:{element.id}','elementType':kind,'elementId':str(element.id),'sourceVersion':int(element.version),'sourceTimestamp':str(element.timestamp),'latitude':lat,'longitude':lon,'tags':selected,'verification':'community_unverified','sourceUrl':f'https://www.openstreetmap.org/{kind}/{element.id}'})
 def node(self,n):self.accept(n,'node')
 def way(self,w):self.accept(w,'way')
 def relation(self,r):self.accept(r,'relation')
def main():
 parser=argparse.ArgumentParser();parser.add_argument('pbf');parser.add_argument('--output',required=True);args=parser.parse_args();p=pathlib.Path(args.pbf)
 reader=osmium.io.Reader(str(p));header=reader.header();snapshot=header.get('osmosis_replication_timestamp');reader.close()
 handler=Candidates()
 for element in osmium.FileProcessor(str(p)).with_filter(osmium.filter.KeyFilter('office')):
  handler.accept(element,'node' if element.is_node() else 'way' if element.is_way() else 'relation')
 data={'schemaVersion':1,'dataset':'egypt-osm-government-node-review','source':SOURCE,'license':LICENSE,'attribution':'© OpenStreetMap contributors, ODbL 1.0','inputSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'snapshotTimestamp':snapshot,'scope':'Only named office=government nodes inside Egypt bounding box. Ways/relations excluded, bounds are not national border proof. Community candidates, not official service identity, hours, fees or verified coordinates. No publish or provider calls.','excludedPolygons':handler.polygon_count,'unnamedNodes':handler.unnamed,'items':sorted(handler.rows,key=lambda x:x['sourceId'])}
 pathlib.Path(args.output).write_text(json.dumps(data,ensure_ascii=False,indent=2));print(json.dumps({'candidates':len(data['items']),'excludedPolygons':handler.polygon_count,'unnamedNodes':handler.unnamed,'snapshotTimestamp':snapshot,'output':args.output}))
if __name__=='__main__':main()
