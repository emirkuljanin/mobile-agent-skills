---
name: on-device-scanning
description: Implement and review native Android and iOS barcode decoding and optical character recognition (OCR). Use when adding a camera scanner, extracting editable fields from images, handling denied camera access, or checking that scanning works offline and respects the project's data policy.
metadata:
  group: mobile
  origin: new
---

# On-device scanning

> **This project's own rules** are in `docs/skills/on-device-scanning.md`, if that file exists. Read it too: where the two disagree, it wins.

## Decide what stays on the device

- Check the project's data policy before choosing a decoder. Keep camera capture, recognition, parsing, lookup and storage separate. A barcode gives you a payload. Looking up a record is a separate operation.
- For first use offline, ship the required models and language data with the app or use capabilities already on the device. Check each supported script. A warm model cache can hide a first-run download.
- For a project that forbids outbound traffic, check SDK telemetry, model updates, transitive dependencies and calls delegated to system services. A bundled model alone gives no such guarantee. For example, [ML Kit documents its metrics](https://developers.google.com/ml-kit/terms).
- Process frames in memory when possible. Keep images, raw codes and recognized text out of logs, crash reports and test artifacts. If temporary files are necessary, keep them private and clean them up on cancellation, errors and success.

## Capture only while the scanner is active

- Request camera access when the person starts a scan. Keep manual entry available when permission is denied, the camera is busy or recognition is unavailable. Preserve the draft when switching input methods.
- **Android.** With [CameraX ImageAnalysis](https://developer.android.com/media/camera/camerax/analyze), bind to the scan screen's lifecycle. For a live preview use `STRATEGY_KEEP_ONLY_LATEST`. Pass the frame rotation through once. Close each `ImageProxy` exactly once on every path, after the last reader finishes. An asynchronous decoder can still be reading when the analyzer returns.
- **iOS.** For [VisionKit live scanning](https://developer.apple.com/documentation/visionkit/scanning-data-with-the-camera), provide `NSCameraUsageDescription` and check both `isSupported` and `isAvailable`. Handle startup failure and interruptions. Stop scanning on dismissal. For a still image, pass its orientation to [Vision](https://developer.apple.com/documentation/vision/recognizing-text-in-images).
- Invalidate pending callbacks when the user leaves or starts another scan. In single-scan mode accept one result, pause analysis and resume only on retry or a new scan. In batch mode define what counts as an intentional repeat.

## Turn detections into a draft

- Restrict formats to those the feature accepts. When several codes are visible, use the selection area or let the person choose. Keep the original format and payload. Preserve leading zeros and document any normalization used for matching.
- Treat scanned values as untrusted input. Validate lengths, allowed formats and applicable check digits. Never open a decoded URL or execute an action simply because it was scanned.
- Distinguish an unreadable code from a valid code with no local match. Offer a rescan for the first and retain the code for manual completion in the second.
- Use text position to associate labels, values, columns and units. A decimal comma, a line break or a neighbouring column can change the meaning. Keep missing or ambiguous fields unset and ask for review before saving uncertain values.
- Preserve manual edits when a late result arrives. Cancel must leave stored data unchanged. Keep field definitions and business rules in the project's product spec.

## Verify the actual claims

| Check | Evidence |
| --- | --- |
| Parsing | Synthetic examples cover leading zeros, mixed units, decimal separators, ambiguous columns and missing values. Compare results across supported platforms. |
| Lifecycle | Exercise denial, retry, rotation, backgrounding and closing during recognition. Repeated frames produce one result in single-scan mode. |
| First use offline | On a clean device or profile without cached models, disconnect before first launch. Read a real printed test code and sample text in each supported script. |
| No outbound data, when required | Inspect the release artifact and merged permissions. With networking available, observe app and delegated traffic on launch, scan, failure, backgrounding and reconnection. Look for delayed uploads. |

Report which builds, devices and paths you checked. Flag anything unverified, including traffic you could not attribute. Passing parser tests or scanning in airplane mode alone cannot establish zero outbound traffic.
