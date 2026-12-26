#!/usr/bin/env bash
set -euo pipefail
target="${1:?target required}"
case "$target" in aarch64-apple-darwin|x86_64-apple-darwin) ;; *) exit 2 ;; esac
for name in APPLE_CERTIFICATE APPLE_CERTIFICATE_PASSWORD APPLE_SIGNING_IDENTITY APPLE_API_ISSUER APPLE_API_KEY APPLE_API_KEY_BASE64; do
  [[ -n "${!name:-}" ]] || { echo "Missing signing secret: $name" >&2; exit 1; }
done
[[ "$APPLE_SIGNING_IDENTITY" == 'Developer ID Application:'* ]] || { echo 'A Developer ID Application identity is required.' >&2; exit 1; }
[[ "$APPLE_API_KEY" =~ ^[A-Za-z0-9]+$ ]] || { echo 'Invalid API key ID' >&2; exit 1; }
umask 077
temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT
export APPLE_API_KEY_PATH="$temp_dir/AuthKey_${APPLE_API_KEY}.p8"
printf '%s' "$APPLE_API_KEY_BASE64" | base64 -D > "$APPLE_API_KEY_PATH"
openssl pkey -in "$APPLE_API_KEY_PATH" -noout
unset APPLE_API_KEY_BASE64
npm run tauri -- build --target "$target" --bundles app,dmg
bundle="src-tauri/target/$target/release/bundle"
apps=("$bundle"/macos/*.app)
dmgs=("$bundle"/dmg/*.dmg)
[[ ${#apps[@]} == 1 && -d "${apps[0]}" && ${#dmgs[@]} == 1 && -f "${dmgs[0]}" ]]
app="${apps[0]}"
dmg="${dmgs[0]}"
codesign --verify --deep --strict --verbose=2 "$app"
codesign -dv --verbose=4 "$app" 2>&1 | grep -F 'Authority=Developer ID Application:'
xcrun stapler validate "$app"
codesign --verify --verbose=2 "$dmg"
# Tauri notarizes the app; also notarize the actual distributable disk image.
xcrun notarytool submit "$dmg" --key "$APPLE_API_KEY_PATH" --key-id "$APPLE_API_KEY" --issuer "$APPLE_API_ISSUER" --wait --timeout 45m --output-format json > "$temp_dir/notary.json"
python3 - "$temp_dir/notary.json" <<'PY'
import json, sys
result = json.load(open(sys.argv[1]))
print("DMG notarization:", result.get("status"), result.get("id"))
if result.get("status") != "Accepted":
    raise SystemExit("Apple did not accept the disk image")
PY
xcrun stapler staple "$dmg"
xcrun stapler validate "$dmg"
spctl --assess --type open --context context:primary-signature --verbose=4 "$dmg"
(cd "$bundle/dmg" && shasum -a 256 -- *.dmg > SHA256SUMS.txt)
