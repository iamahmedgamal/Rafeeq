package eg.rafeeq.app;
import android.content.Context;
import android.content.Intent;
import android.media.MediaPlayer;
import java.lang.reflect.Field;
import android.os.Build;
import android.os.SystemClock;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class RadioRuntimeTest {
  private void action(String action) {
    Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
    Intent intent=new Intent(context,RuntimeServiceProbe.class).setAction(action);
    if(action.equals(RafeeqAudioService.ACT_PLAY))intent.putExtra("url","http://127.0.0.1:8765/radio").putExtra("live",true).putExtra("title","Private Android radio runtime test");
    InstrumentationRegistry.getInstrumentation().runOnMainSync(()->{if(Build.VERSION.SDK_INT>=26)context.startForegroundService(intent);else context.startService(intent);});
  }
  private void waitState(String expected,long timeout){long end=SystemClock.elapsedRealtime()+timeout;while(SystemClock.elapsedRealtime()<end){if(expected.equals(RafeeqAudioService.radioStatus))return;SystemClock.sleep(200);}assertEquals(expected,RafeeqAudioService.radioStatus);}
  private void advancing() throws Exception {
    final int[] positions=new int[2];
    Field field=RafeeqAudioService.class.getDeclaredField("player");field.setAccessible(true);
    // Inspect the real service instance through a test-only lifecycle callback.
    for(int i=0;i<2;i++){
      final int index=i;
      InstrumentationRegistry.getInstrumentation().runOnMainSync(()->{
        try {MediaPlayer player=(MediaPlayer)field.get(RuntimeServiceProbe.instance);assertNotNull(player);assertTrue(player.isPlaying());positions[index]=player.getCurrentPosition();}
        catch(IllegalAccessException error){throw new AssertionError(error);}
      });
      if(i==0)SystemClock.sleep(3000);
    }
    assertTrue("Native playback time must advance",positions[1]>positions[0]+1500);
    System.out.println("RAFEEQ_NATIVE_POSITION "+positions[0]+" -> "+positions[1]);
  }
  @Test public void actualPlatformNetworkDecodeBackgroundPauseResume() throws Exception {
    try {
      Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
      context.startActivity(new Intent(context,RuntimeActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
      SystemClock.sleep(2000);
      action(RafeeqAudioService.ACT_PLAY);waitState("playing",18000);advancing();
      InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("input keyevent 3").close();
      SystemClock.sleep(15000);assertEquals("playing",RafeeqAudioService.radioStatus);
      InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("input keyevent 223").close();
      SystemClock.sleep(15000);assertEquals("playing",RafeeqAudioService.radioStatus);
      action(RafeeqAudioService.ACT_PAUSE_ONLY);waitState("paused",3000);
      action(RafeeqAudioService.ACT_PAUSE);waitState("playing",18000);advancing();
      SystemClock.sleep(5000);assertEquals("playing",RafeeqAudioService.radioStatus);
      InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("input keyevent 224").close();
      action(RafeeqAudioService.ACT_PAUSE_ONLY);waitState("paused",3000);
      System.out.println("RAFEEQ_RUNTIME_NETWORK_MEDIA_BACKGROUND_SCREENOFF_PAUSE_RESUME_PASS");
    } finally {action(RafeeqAudioService.ACT_STOP);}
  }
}
