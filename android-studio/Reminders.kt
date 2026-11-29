package com.example.okumagunlugum

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

// Hatırlatmalar: her gün seçilen saatte bir kez çalışır, okuma verisine göre bildirim gönderir.
// Uygulama kapalıyken de çalışır; veriyi uygulama her kayıttan sonra buraya yazar.
object Reminders {
    const val ACTION = "okumagunlugum.HATIRLAT"
    private const val CHANNEL = "okuma"
    private const val PREFS = "okuma_hatirlatma"
    private val MONTHS = arrayOf("Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık")

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun data(c: Context): JSONObject =
        try { JSONObject(prefs(c).getString("data", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }

    fun save(c: Context, json: String) {
        prefs(c).edit().putString("data", json).apply()
        schedule(c)
    }

    fun schedule(c: Context) {
        val d = data(c)
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = PendingIntent.getBroadcast(
            c, 1, Intent(c, ReminderReceiver::class.java).setAction(ACTION),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        am.cancel(pi)
        if (!d.optBoolean("any", true)) return
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, d.optInt("hour", 21))
            set(Calendar.MINUTE, d.optInt("minute", 0))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= System.currentTimeMillis() + 1000) add(Calendar.DAY_OF_YEAR, 1)
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
    }

    private fun key(cal: Calendar) = String.format(
        Locale.US, "%04d-%02d-%02d",
        cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH)
    )

    private fun millis(k: String): Long {
        val p = k.split("-")
        val cal = Calendar.getInstance()
        cal.clear()
        cal.set(p[0].toInt(), p[1].toInt() - 1, p[2].toInt(), 12, 0)
        return cal.timeInMillis
    }

    private fun daysBetween(a: String, b: String): Int =
        try { Math.round((millis(b) - millis(a)) / 86_400_000.0).toInt() } catch (e: Exception) { -1 }

    fun check(c: Context) {
        val d = data(c)
        val now = Calendar.getInstance()
        val today = key(now)
        val last = d.optString("lastRead", "")
        val since = if (last.isEmpty()) -1 else daysBetween(last, today)
        val inact = d.optInt("inactivityDays", 3).coerceAtLeast(1)
        val streak = d.optInt("streakDays", 0)
        val goal = d.optInt("dailyGoal", 40)

        // 1) Okuma hatırlatmaları (bugün okuduysan hiçbiri gelmez)
        if (since != 0) {
            when {
                d.optBoolean("inactivity", true) && since >= inact && (since - inact) % inact == 0 ->
                    show(c, 1, "$since gündür kitap okumuyorsun", "Birkaç sayfayla bile olsa yeniden başlamaya ne dersin? 📖", "log")
                d.optBoolean("streakWarn", true) && since == 1 && streak >= 2 ->
                    show(c, 1, "$streak günlük serin bitmek üzere 🔥", "Bugün birkaç sayfa okursan seri devam eder.", "log")
                d.optBoolean("daily", true) ->
                    show(c, 1, "Bugün henüz okumadın 📖", "Günlük hedefin $goal sayfa. Biraz okuyalım mı?", "log")
            }
        }

        // 2) Ay ve yıl özetleri (ayın 1'inde)
        if (d.optBoolean("summary", true) && now.get(Calendar.DAY_OF_MONTH) == 1) {
            val prev = (now.clone() as Calendar).apply { add(Calendar.MONTH, -1) }
            val mk = String.format(Locale.US, "%04d-%02d", prev.get(Calendar.YEAR), prev.get(Calendar.MONTH) + 1)
            val pages = d.optJSONObject("months")?.optInt(mk, 0) ?: 0
            if (pages > 0) {
                show(c, 2, "${MONTHS[prev.get(Calendar.MONTH)]} özetin hazır 📊", "Geçen ay $pages sayfa okudun. Özetine göz at.", "summary-month")
            }
            if (now.get(Calendar.MONTH) == Calendar.JANUARY) {
                val y = (now.get(Calendar.YEAR) - 1).toString()
                val yp = d.optJSONObject("years")?.optInt(y, 0) ?: 0
                val yb = d.optJSONObject("yearBooks")?.optInt(y, 0) ?: 0
                if (yp > 0) show(c, 3, "$y yılının özeti hazır 🎉", "$y yılında $yb kitap bitirdin, $yp sayfa okudun.", "summary-year")
            }
        }

        // 3) Okunacaklar listesinde 2 aydan uzun bekleyen kitaplar (en fazla ayda bir)
        if (d.optBoolean("want", true)) {
            val arr = d.optJSONArray("wantAdded")
            var old = 0
            if (arr != null) for (i in 0 until arr.length()) if (daysBetween(arr.optString(i), today) >= 60) old++
            val lastWant = prefs(c).getString("lastWant", "") ?: ""
            if (old > 0 && (lastWant.isEmpty() || daysBetween(lastWant, today) >= 30)) {
                show(c, 4, "Okunacaklar listen seni bekliyor 📚", "$old kitap 2 aydan uzun süredir listede. Sana bir okuma planı hazırladım.", "plan")
                prefs(c).edit().putString("lastWant", today).apply()
            }
        }

        schedule(c)
    }

    fun show(c: Context, id: Int, title: String, text: String, open: String) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = c.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CHANNEL, "Okuma hatırlatmaları", NotificationManager.IMPORTANCE_DEFAULT))
        }
        val intent = Intent(c, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("open", open)
        }
        val pi = PendingIntent.getActivity(c, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_menu_agenda)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(pi)
            .setAutoCancel(true)
            .build()
        try { NotificationManagerCompat.from(c).notify(id, n) } catch (_: SecurityException) {}
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == Reminders.ACTION) Reminders.check(c) else Reminders.schedule(c)
    }
}
