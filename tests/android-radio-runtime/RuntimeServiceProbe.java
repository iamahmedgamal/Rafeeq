package eg.rafeeq.app;
/** Debug-only instance access. No production code or exported component. */
public class RuntimeServiceProbe extends RafeeqAudioService {
 static RuntimeServiceProbe instance;
 @Override public void onCreate(){super.onCreate();instance=this;}
 @Override public void onDestroy(){super.onDestroy();instance=null;}
}
