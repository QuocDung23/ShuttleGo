#!/usr/bin/env bash
set -euo pipefail

xcrun simctl push "${1:-booted}" vn.shuttlego.app - <<'JSON'
{
  "aps": {
    "alert": {
      "title": "ShuttleGo",
      "body": "Bạn có đơn đặt sân mới (mô phỏng)."
    },
    "sound": "default"
  }
}
JSON
