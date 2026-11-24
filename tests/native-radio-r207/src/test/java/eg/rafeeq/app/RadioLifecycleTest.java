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
}
