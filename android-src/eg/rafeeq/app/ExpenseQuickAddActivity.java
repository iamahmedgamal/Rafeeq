package eg.rafeeq.app;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Locale;
import java.util.TimeZone;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;

// Quick add from the expenses widget "+": a small floating form, the app does not open.
// WebView storage cannot be written from native code while the app is closed, so the entry goes to a
// pending queue in the widget preferences. The widget counts it right away, and the app moves it into
// the real expense list the next time it opens (same id, so nothing is added twice).
public class ExpenseQuickAddActivity extends Activity {
  static final Object LOCK = new Object();
  static final String PENDING_KEY = "expPending";
  static final int MAX_PENDING = 200;
  static final double MAX_AMOUNT = 10000000d;
  private static final String[][] CATS = {
    {"food", "أكل وشرب"}, {"transport", "مواصلات"}, {"shopping", "تسوق"}, {"home", "البيت"},
    {"health", "صحة"}, {"kids", "الأولاد"}, {"fun", "خروج وترفيه"}, {"other", "أخرى"}
  };

  private String category = "other";
  private boolean saving = false;
  private final ArrayList<TextView> chips = new ArrayList<TextView>();
  private EditText amountField;
  private EditText noteField;

  private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

  private static GradientDrawable box(int color, int radiusDp, float density) {
    GradientDrawable g = new GradientDrawable();
    g.setColor(color);
    g.setCornerRadius(radiusDp * density);
    return g;
  }

  @Override
  protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
    getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    float d = getResources().getDisplayMetrics().density;

    FrameLayout root = new FrameLayout(this);
    root.setBackgroundColor(Color.parseColor("#99000000"));
    root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
    root.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });

    LinearLayout panel = new LinearLayout(this);
    panel.setOrientation(LinearLayout.VERTICAL);
    panel.setPadding(dp(18), dp(16), dp(18), dp(16));
    panel.setBackground(box(Color.parseColor("#0B2529"), 22, d));
    panel.setClickable(true);
    FrameLayout.LayoutParams plp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
    plp.leftMargin = dp(20);
    plp.rightMargin = dp(20);
    root.addView(panel, plp);

    TextView title = new TextView(this);
    title.setText("سجّل مصروف");
    title.setTextColor(Color.parseColor("#F4B942"));
    title.setTextSize(17);
    title.setTypeface(null, android.graphics.Typeface.BOLD);
    panel.addView(title);

    amountField = new EditText(this);
    amountField.setHint("المبلغ (ج.م)");
    amountField.setHintTextColor(Color.parseColor("#6E8F8A"));
    amountField.setTextColor(Color.WHITE);
    amountField.setTextSize(26);
    amountField.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
    amountField.setSingleLine(true);
    amountField.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
    amountField.setPadding(dp(14), dp(8), dp(14), dp(8));
    amountField.setBackground(box(Color.parseColor("#12383D"), 14, d));
    LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    alp.topMargin = dp(10);
    panel.addView(amountField, alp);

    noteField = new EditText(this);
    noteField.setHint("البند (اختياري)");
    noteField.setHintTextColor(Color.parseColor("#6E8F8A"));
    noteField.setTextColor(Color.WHITE);
    noteField.setTextSize(15);
    noteField.setSingleLine(true);
    noteField.setFilters(new InputFilter[] { new InputFilter.LengthFilter(80) });
    noteField.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
    noteField.setPadding(dp(14), dp(8), dp(14), dp(8));
    noteField.setBackground(box(Color.parseColor("#12383D"), 14, d));
    LinearLayout.LayoutParams nlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    nlp.topMargin = dp(8);
    panel.addView(noteField, nlp);

    // Two static rows of four so no chip is ever cut mid-label at the panel edge.
    LinearLayout rows = new LinearLayout(this);
    rows.setOrientation(LinearLayout.VERTICAL);
    LinearLayout row = null;
    for (int i = 0; i < CATS.length; i++) {
      if (i % 4 == 0) {
        row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        if (i > 0) rlp.topMargin = dp(6);
        rows.addView(row, rlp);
      }
      final String id = CATS[i][0];
      TextView chip = new TextView(this);
      chip.setText(CATS[i][1]);
      chip.setTextSize(12);
      chip.setGravity(Gravity.CENTER);
      chip.setSingleLine(true);
      chip.setPadding(dp(4), dp(7), dp(4), dp(7));
      chip.setTag(id);
      chip.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { category = id; paintChips(); } });
      LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
      if (i % 4 > 0) clp.leftMargin = dp(6);
      row.addView(chip, clp);
      chips.add(chip);
    }
    LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    slp.topMargin = dp(10);
    panel.addView(rows, slp);
    paintChips();

    LinearLayout buttons = new LinearLayout(this);
    buttons.setOrientation(LinearLayout.HORIZONTAL);
    LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    blp.topMargin = dp(14);
    panel.addView(buttons, blp);

    TextView save = new TextView(this);
    save.setText("حفظ");
    save.setGravity(Gravity.CENTER);
    save.setTextColor(Color.parseColor("#06201B"));
    save.setTextSize(16);
    save.setTypeface(null, android.graphics.Typeface.BOLD);
    save.setBackground(box(Color.parseColor("#F4B942"), 14, d));
    save.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { save(); } });
    LinearLayout.LayoutParams sp1 = new LinearLayout.LayoutParams(0, dp(46), 2f);
    buttons.addView(save, sp1);

    TextView cancel = new TextView(this);
    cancel.setText("إلغاء");
    cancel.setGravity(Gravity.CENTER);
    cancel.setTextColor(Color.parseColor("#BFD6D1"));
    cancel.setTextSize(15);
    cancel.setBackground(box(Color.parseColor("#12383D"), 14, d));
    cancel.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
    LinearLayout.LayoutParams cp1 = new LinearLayout.LayoutParams(0, dp(46), 1f);
    cp1.rightMargin = dp(8);
    buttons.addView(cancel, cp1);

    setContentView(root);
    amountField.requestFocus();
  }

  private void paintChips() {
    float d = getResources().getDisplayMetrics().density;
    for (int i = 0; i < chips.size(); i++) {
      TextView c = chips.get(i);
      boolean on = category.equals(String.valueOf(c.getTag()));
      c.setBackground(box(Color.parseColor(on ? "#F4B942" : "#17383D"), 16, d));
      c.setTextColor(Color.parseColor(on ? "#06201B" : "#FFFFFF"));
    }
  }

  // Latin, Arabic-Indic and Persian digits; comma or Arabic decimal separators. Returns NaN when unreadable.
  static double parseAmount(String raw) {
    if (raw == null) return Double.NaN;
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < raw.length(); i++) {
      char ch = raw.charAt(i);
      if (ch >= '\u0660' && ch <= '\u0669') sb.append((char) ('0' + (ch - '\u0660')));
      else if (ch >= '\u06F0' && ch <= '\u06F9') sb.append((char) ('0' + (ch - '\u06F0')));
      else if (ch == '\u066B' || ch == '\u060C' || ch == ',' || ch == '.') sb.append('.');
      else if (ch >= '0' && ch <= '9') sb.append(ch);
    }
    String s = sb.toString();
    int first = s.indexOf('.');
    if (first >= 0) s = s.substring(0, first + 1) + s.substring(first + 1).replace(".", "");
    if (s.length() == 0 || ".".equals(s)) return Double.NaN;
    try { return Math.round(Double.parseDouble(s) * 100d) / 100d; } catch (Exception e) { return Double.NaN; }
  }

  static String cairoToday() {
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    f.setTimeZone(TimeZone.getTimeZone("Africa/Cairo"));
    return f.format(new java.util.Date());
  }

  private void save() {
    if (saving) return;
    double amount = parseAmount(amountField.getText().toString());
    if (Double.isNaN(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      Toast.makeText(this, "المبلغ مش مظبوط", Toast.LENGTH_SHORT).show();
      return;
    }
    saving = true;
    try {
      SharedPreferences sp = getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
      synchronized (LOCK) {
        JSONArray arr;
        try { arr = new JSONArray(sp.getString(PENDING_KEY, "[]")); } catch (Exception e) { arr = new JSONArray(); }
        if (arr.length() >= MAX_PENDING) {
          saving = false;
          Toast.makeText(this, "فيه مصروفات كتير مستنية. افتح رفيق الأول", Toast.LENGTH_LONG).show();
          return;
        }
        JSONObject o = new JSONObject();
        long now = System.currentTimeMillis();
        o.put("id", "ex_w" + Long.toString(now, 36) + UUID.randomUUID().toString().replace("-", "").substring(0, 6));
        o.put("amount", amount);
        o.put("category", category);
        o.put("note", noteField.getText().toString().trim());
        o.put("date", cairoToday());
        o.put("createdAt", now);
        arr.put(o);
        sp.edit().putString(PENDING_KEY, arr.toString()).commit();
      }
      refreshWidgets(this);
      Toast.makeText(this, "اتسجّل", Toast.LENGTH_SHORT).show();
      finish();
    } catch (Exception e) {
      saving = false;
      Toast.makeText(this, "ماقدرناش نحفظ المصروف", Toast.LENGTH_SHORT).show();
    }
  }

  static void refreshWidgets(Context ctx) {
    AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
    int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, ExpensesWidgetProvider.class));
    if (ids != null && ids.length > 0) {
      Intent i = new Intent(ctx, ExpensesWidgetProvider.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
      i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
      ctx.sendBroadcast(i);
    }
  }
}
