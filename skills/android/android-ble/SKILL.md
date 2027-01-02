---
name: android-ble
description: Bluetooth Low Energy on native Android with BluetoothGatt, covering permissions per API level, scanning, connecting, one operation at a time, MTU, notifications, bonding, status 133, reconnects, background limits and safe logging. Use when implementing or debugging a BLE connection on Android.
metadata:
  group: android
  origin: used
---

# BLE on Android

> **This project's own rules** are in `docs/skills/android-ble.md`, if that file exists. Read it too: where the two disagree, it wins.

Tested in practice with one device on one phone. Other peripherals and vendors behave differently: treat the numbers as a start.

## Contract: keep the transport dumb
```kotlin
interface DeviceTransport { suspend fun connect(target: Target): ConnectedDevice }
interface ConnectedDevice : AutoCloseable {
    val frames: Flow<ByteArray>            // ends when the link ends
    suspend fun write(frame: ByteArray)    // one at a time
}
```
It only moves bytes. Protocol, retries of a whole sync and storage live above it. One app-wide owner opens links, so two features never fight over the device.

## Permissions
| API | Manifest and runtime |
|---|---|
| 31+ | `BLUETOOTH_SCAN` (with `neverForLocation` if that's true) and `BLUETOOTH_CONNECT` |
| up to 30 | `BLUETOOTH`, `BLUETOOTH_ADMIN`, `ACCESS_FINE_LOCATION`, all with `maxSdkVersion="30"`. Location must also be **switched on**, or a scan finds nothing without an error |

Results: `Granted | Denied(permanently) | BluetoothOff | LocationOff`. Each one needs its own text.

## Connecting
- `connectGatt(context, false, callback, TRANSPORT_LE)`.
- Order: connect → MTU → discover services → subscribe → write.
- **One GATT operation at a time.** Queue them, and let a callback complete only an operation of its own kind: a late MTU answer must not finish the discovery.
- Timeouts for everything: scan about 20 s, connect 15 s, an operation 10 s. Subscribing may take up to 60 s, because the pairing dialog can appear there.
- Status 133 while connecting is common: close, wait a second, try again, at most three times.
- **Always `close()` the gatt.** `disconnect()` alone leaks one of the few client slots.
- When the link drops, end `frames`. Otherwise the code above waits for its own timeout.

## API 33 and later
`writeCharacteristic(c, value, type)`, `writeDescriptor(d, value)` and the callback with a `value` parameter are new. Support both ways in one helper.

## Bonding
- Usually don't call `createBond()`: when a characteristic needs encryption, Android shows the dialog by itself.
- A refused dialog can look like a plain disconnect. Handle "link lost while subscribing" as "pairing may have been refused".
- Never delete a bond from code. The device may accept no second one.

## Commands to a device
Sort every command by what it can break: **reads** / **changes a setting** / **can't be undone** (reset, firmware). The second group needs the owner's yes, for each run. The third isn't in the app at all.

## Background, logs, tests
- Connect to a remembered address. Don't scan in the background.
- Log operation and status, never the payload or the full address.
- Unit tests use a fake transport with scripted frames. The emulator is no proof for BLE: keep a device checklist.
