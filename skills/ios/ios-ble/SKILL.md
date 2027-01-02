---
name: ios-ble
description: Bluetooth Low Energy on native iOS with CoreBluetooth, covering permission, manager and peripheral lifetime, scanning, connecting to a known device, notifications, writes, MTU, background restoration and safe logging. Use when implementing or debugging a BLE connection on iOS.
metadata:
  group: ios
  origin: adapted
---

# BLE on iOS

> **This project's own rules** are in `docs/skills/ios-ble.md`, if that file exists. Read it too: where the two disagree, it wins.

Same contract as on Android (`android-ble`): the transport only moves bytes, one app-wide owner opens links, and protocol and storage live above it.

## Basics
- `NSBluetoothAlwaysUsageDescription` in `Info.plist`, translated. Without it the app **crashes** at first use.
- iOS asks for permission when the first `CBCentralManager` is created. Create it when the user starts something with Bluetooth, not at launch.
- Wait for `.poweredOn` before you do anything. `unauthorized`, `poweredOff` and `unsupported` each need their own text.
- **Keep a strong reference** to the manager and the `CBPeripheral`. A released peripheral cancels the connection without an error.
- Callbacks arrive on the queue you gave the manager. Use one queue, and hand results over with a continuation or an `AsyncStream`.

## Connecting
1. A known device: `retrievePeripherals(withIdentifiers:)`, then connect. Also ask `retrieveConnectedPeripherals(withServices:)`: a device that's already connected doesn't show up in a scan.
2. Otherwise scan **with a service filter**, and stop the scan when you've found it.
3. `connect` has **no timeout**. Add your own, and call `cancelPeripheralConnection` when it runs out.
4. Discover only the services and characteristics you need, then `setNotifyValue(true, …)`, then write.
- There's no MAC address. `identifier` is a UUID that's different on each phone: save it, but never use it to compare phones.
- The MTU is negotiated by iOS. Ask `maximumWriteValueLength(for:)`.
- `.withResponse` waits for `didWriteValueFor`. For `.withoutResponse`, wait for `canSendWriteWithoutResponse`.
- iOS shows the pairing dialog by itself when a characteristic needs encryption. An app can't remove a pairing: only the user can, in Settings.

## Background
- `bluetooth-central` in `UIBackgroundModes` lets the app go on during events. Scans without a service filter find nothing there.
- To be started again after iOS ended the app: a restore identifier for the manager, and `willRestoreState`. A swipe by the user stops that too.
- A pending `connect` waits until the device shows up. That's the usual way to wake up for a device.

## Commands, logs, tests
- Sort commands by what they can break (reads / changes a setting / can't be undone), as in `android-ble`.
- Log the operation and the error code, never the payload.
- The simulator has no Bluetooth. Unit tests use a fake transport with scripted frames, and the rest is a device checklist.
