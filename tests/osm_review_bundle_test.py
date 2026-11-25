import hashlib, importlib.util, json, pathlib, tempfile, unittest
from unittest.mock import patch
SPEC=importlib.util.spec_from_file_location('osm_builder', pathlib.Path(__file__).parents[1]/'scripts/data/build-osm-review.py')
m=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(m)
class BundleTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.temp.name);self.pbf=self.root/'egypt.osm.pbf';self.pbf.write_bytes(b'local synthetic PBF bytes');self.md5=self.root/'source.md5';self.md5.write_text(hashlib.md5(self.pbf.read_bytes()).hexdigest()+'  '+self.pbf.name);self.out=self.root/'bundle'
 def tearDown(self):self.temp.cleanup()
 def test_checksum(self):self.assertEqual(m.verify(self.pbf,self.md5)['sha256'],hashlib.sha256(self.pbf.read_bytes()).hexdigest())
 def test_corruption(self):
  self.pbf.write_bytes(b'corrupt')
  with self.assertRaises(ValueError):m.build(self.pbf,self.md5,self.out)
  self.assertFalse(self.out.exists())
 def test_wrong_filename(self):
  self.md5.write_text('a'*32+'  another.pbf')
  with self.assertRaises(ValueError):m.verify(self.pbf,self.md5)
 def test_multiple_lines(self):
  self.md5.write_text(self.md5.read_text()+'\n'+self.md5.read_text())
  with self.assertRaises(ValueError):m.verify(self.pbf,self.md5)
 def test_previous_requires_checksum(self):
  with self.assertRaises(ValueError):m.build(self.pbf,self.md5,self.out,self.pbf)
 def test_existing_output_preserved(self):
  self.out.mkdir();(self.out/'retained').write_text('retained')
  with self.assertRaises(ValueError):m.build(self.pbf,self.md5,self.out)
  self.assertEqual((self.out/'retained').read_text(),'retained')
 def test_extraction_failure_cleans_staging(self):
  with patch.object(m.subprocess,'run',side_effect=RuntimeError('synthetic failure')):
   with self.assertRaises(RuntimeError):m.build(self.pbf,self.md5,self.out)
  self.assertFalse(self.out.exists());self.assertFalse(list(self.root.glob('.osm-review-*')))
 def test_mid_extraction_change_rejected(self):
  def fake(command,**kwargs):pathlib.Path(command[-1]).write_text(json.dumps({'inputSha256':'0'*64}))
  with patch.object(m.subprocess,'run',side_effect=fake):
   with self.assertRaises(ValueError):m.build(self.pbf,self.md5,self.out)
  self.assertFalse(self.out.exists());self.assertFalse(list(self.root.glob('.osm-review-*')))
if __name__=='__main__':unittest.main()
