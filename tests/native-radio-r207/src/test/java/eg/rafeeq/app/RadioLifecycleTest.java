package eg.rafeeq.app;
import android.content.Intent;
import android.media.AudioManager;
import java.lang.reflect.Field;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.android.controller.ServiceController;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class)
@Config(manifest=Config.NONE,sdk=28)
public class RadioLifecycleTest {
 @Test public void diagnosticSnapshotIsBoundedAndReflectsRealLifecycle()throws Exception{
  RafeeqAudioService.diagnoseRadio("prepare","media_1_-1004");assertEquals("prepare",RafeeqAudioService.radioPhase);assertEquals("media_1_-1004",RafeeqAudioService.radioError);
  ServiceController<RafeeqAudioService> c=Robolectric.buildService(RafeeqAudioService.class).create();RafeeqAudioService s=c.get();assertEquals("service_created",RafeeqAudioService.radioPhase);assertEquals("",RafeeqAudioService.radioError);
  s.onStartCommand(new Intent(s,RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PAUSE_ONLY),0,1);assertEquals("paused",RafeeqAudioService.radioPhase);c.destroy();
 }
 @Test public void radiojarRedirectUsesTLSWithoutLosingToken()throws Exception{
  assertEquals("https://n13.radiojar.com/stream?rj-tok=fixture&rj-ttl=5",RafeeqAudioService.secureRadioRedirect("http://n13.radiojar.com/stream?rj-tok=fixture&rj-ttl=5"));
  for(String url:new String[]{"https://n13.radiojar.com/stream?x=1","http://other.example/stream","http://n13.radiojar.com.evil.invalid/stream","http://n13.radiojar.com:8080/stream","http://user@n13.radiojar.com/stream"})assertEquals(url,RafeeqAudioService.secureRadioRedirect(url));
 }
 private void set(Object o,String n,Object v)throws Exception{Field f=o.getClass().getDeclaredField(n);f.setAccessible(true);f.set(o,v);}
 private Object get(Object o,String n)throws Exception{Field f=o.getClass().getDeclaredField(n);f.setAccessible(true);return f.get(o);}
 @Test public void explicitPauseDuringPrepareIsIdempotentAndKeepsSession()throws Exception{
  ServiceController<RafeeqAudioService> c=Robolectric.buildService(RafeeqAudioService.class).create();RafeeqAudioService s=c.get();
  set(s,"liveStream",true);set(s,"preparing",true);set(s,"curUrl","https://example.invalid/radio");long generation=(long)get(s,"playbackGeneration");
  Intent pause=new Intent(s,RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PAUSE_ONLY);
  s.onStartCommand(pause,0,1);assertFalse((boolean)get(s,"preparing"));assertFalse((boolean)get(s,"isPlaying"));assertTrue((long)get(s,"playbackGeneration")>generation);assertEquals("paused",RafeeqAudioService.radioStatus);assertNotNull(get(s,"mediaSession"));
  s.onStartCommand(pause,0,2);assertFalse((boolean)get(s,"preparing"));assertEquals("paused",RafeeqAudioService.radioStatus);c.destroy();
 }
 @Test public void permanentFocusLossPausesRatherThanDestroyingSession()throws Exception{
  ServiceController<RafeeqAudioService> c=Robolectric.buildService(RafeeqAudioService.class).create();RafeeqAudioService s=c.get();set(s,"liveStream",true);set(s,"isPlaying",true);
  ((AudioManager.OnAudioFocusChangeListener)get(s,"focusListener")).onAudioFocusChange(AudioManager.AUDIOFOCUS_LOSS);
  assertEquals("paused",RafeeqAudioService.radioStatus);assertFalse((boolean)get(s,"isPlaying"));assertNotNull(get(s,"mediaSession"));c.destroy();
 }
 @Test public void notificationTogglePausesAndResumesTheSamePlayer()throws Exception{
  ServiceController<RafeeqAudioService> c=Robolectric.buildService(RafeeqAudioService.class).create();RafeeqAudioService s=c.get();
  android.media.MediaPlayer player=new android.media.MediaPlayer();
  org.robolectric.shadows.ShadowMediaPlayer shadow=org.robolectric.shadow.api.Shadow.extract(player);
  org.robolectric.shadows.ShadowMediaPlayer.addMediaInfo(org.robolectric.shadows.util.DataSource.toDataSource("https://example.invalid/fake"),new org.robolectric.shadows.ShadowMediaPlayer.MediaInfo(600000,0));
  player.setDataSource("https://example.invalid/fake");
  shadow.setState(org.robolectric.shadows.ShadowMediaPlayer.State.PREPARED);
  set(s,"liveStream",true);set(s,"player",player);
  Intent toggle=new Intent(s,RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PAUSE);
  s.onStartCommand(toggle,0,1);assertTrue(player.isPlaying());assertEquals("playing",RafeeqAudioService.radioStatus);
  s.onStartCommand(toggle,0,2);assertFalse(player.isPlaying());assertEquals("paused",RafeeqAudioService.radioStatus);
  android.app.Notification n=((org.robolectric.shadows.ShadowService)org.robolectric.shadow.api.Shadow.extract(s)).getLastForegroundNotification();assertNotNull(n);assertEquals(2,n.actions.length);assertEquals("تشغيل",n.actions[0].title.toString());
  s.onStartCommand(toggle,0,3);assertTrue(player.isPlaying());assertSame(player,get(s,"player"));assertEquals("playing",RafeeqAudioService.radioStatus);c.destroy();
 }
 public static class BlockingOpenService extends RafeeqAudioService {
  static java.util.concurrent.CountDownLatch entered,release,completed;
  static volatile boolean onMain;
  @Override protected void configurePlayerDataSource(android.media.MediaPlayer candidate,String url)throws Exception{
   onMain=android.os.Looper.myLooper()==android.os.Looper.getMainLooper();entered.countDown();
   if(!release.await(5,java.util.concurrent.TimeUnit.SECONDS))throw new Exception("fixture timeout");
   completed.countDown();
  }
 }
 @Test public void blockedDataSourceDoesNotBlockPauseAndLatePlayerIsDiscarded()throws Exception{
  BlockingOpenService.entered=new java.util.concurrent.CountDownLatch(1);BlockingOpenService.release=new java.util.concurrent.CountDownLatch(1);BlockingOpenService.completed=new java.util.concurrent.CountDownLatch(1);
  ServiceController<BlockingOpenService> c=Robolectric.buildService(BlockingOpenService.class).create();BlockingOpenService service=c.get();
  Field live=RafeeqAudioService.class.getDeclaredField("liveStream");live.setAccessible(true);live.set(service,true);
  Field preparing=RafeeqAudioService.class.getDeclaredField("preparing");preparing.setAccessible(true);preparing.set(service,true);
  java.lang.reflect.Method open=RafeeqAudioService.class.getDeclaredMethod("startResolvedUrl",String.class);open.setAccessible(true);open.invoke(service,"https://example.invalid/blocked");
  assertTrue(BlockingOpenService.entered.await(3,java.util.concurrent.TimeUnit.SECONDS));assertFalse(BlockingOpenService.onMain);
  service.onStartCommand(new Intent(service,RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PAUSE_ONLY),0,1);
  assertEquals("paused",RafeeqAudioService.radioStatus);assertFalse((boolean)preparing.get(service));
  BlockingOpenService.release.countDown();assertTrue(BlockingOpenService.completed.await(3,java.util.concurrent.TimeUnit.SECONDS));Thread.sleep(100);((org.robolectric.shadows.ShadowLooper)org.robolectric.shadow.api.Shadow.extract(android.os.Looper.getMainLooper())).idle();
  Field player=RafeeqAudioService.class.getDeclaredField("player");player.setAccessible(true);assertNull(player.get(service));assertEquals("paused",RafeeqAudioService.radioStatus);c.destroy();
 }
}
