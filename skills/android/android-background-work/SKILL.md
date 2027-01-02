---
name: android-background-work
description: Reliable background work on Android, covering WorkManager, foreground services, exact alarms, Doze and standby buckets, one owner per sync, retries and how to find out why a run is missing. Use when scheduling sync, uploads or reminders, or when background work runs late, twice or never.
metadata:
  group: android
  origin: used
---

# Background work on Android

> **This project's own rules** are in `docs/skills/android-background-work.md`, if that file exists. Read it too: where the two disagree, it wins.

## Choose
| Need | Use |
|---|---|
| Later, must happen, survives a restart | WorkManager |
| Now, takes a while, the user should see it | foreground service with the right type, or a user-initiated data transfer job |
| At an exact minute (alarm, calendar) | `AlarmManager` exact alarm: needs a permission, and the store asks why |
| Only while the app is open | a coroutine in an app-scoped object |

Android decides **when** a periodic job runs. The shortest period is 15 minutes, and hours of delay are normal. Never promise a time in the UI.

## WorkManager
- Unique names: `enqueueUniquePeriodicWork(name, KEEP or UPDATE, …)`. Otherwise each app start adds another job.
- The worker is thin. It calls the **same** app-scoped owner as the button does, so a manual and a background run never overlap.
- Constraints for what the work needs (network, charging), not more: each one delays it.
- `Result.retry()` only for errors that can pass, with backoff and a last attempt. A wrong password is `failure()`.
- A normal worker is stopped after about 10 minutes. Work in steps that can be continued.
- `CoroutineWorker` gets cancelled when Android stops it: clean up in `finally`, and don't record that as an error.

## Notifications and reminders
- Android 13 and later need `POST_NOTIFICATIONS`. Ask when the user turns the feature on, not at first launch.
- Plan reminders again after a restart, an app update and a change of time or time zone.

## Tell the user, and yourself
Save the last run: when, what started it, how it ended. Show it on a diagnostics screen. Without it, "background sync doesn't work" can't be answered.

## Testing
```bash
adb shell dumpsys jobscheduler | grep <package>
adb shell cmd jobscheduler run -f -n androidx.work.systemjobscheduler <package> <jobId>   # older WorkManager: without -n
adb shell dumpsys deviceidle force-idle      # Doze on; "unforce" turns it off
adb shell am get-standby-bucket <package>
```
- WorkManager has its own schedule as well: a job forced before it's due is put off again.
- `am force-stop` stops all jobs until the app is opened again. That's not the same as the system ending the process.
- Is a run missing? **Read the phone's record before you install a new version**, because an install changes the schedule: `dumpsys jobscheduler`, `dumpsys usagestats <package>`, `logcat -b events`.
- Some vendors stop background work harder than Android itself. Test on a phone of the brand your users have.
