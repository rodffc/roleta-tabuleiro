#!/usr/bin/env bash
set -euo pipefail

package=br.com.rodrigo.roletatabuleiro
previous="$RUNNER_TEMP/roleta-anterior.apk"

package_info() {
  adb shell dumpsys package "$package" | tr -d '\r'
}

if [[ -f "$previous" ]]; then
  adb install "$previous"
  before=$(package_info)
  first_install=$(sed -nE 's/^[[:space:]]*firstInstallTime=(.*)$/\1/p' <<< "$before")
  previous_version=$(sed -nE 's/^[[:space:]]*versionCode=([0-9]+).*$/\1/p' <<< "$before")
  [[ -n "$first_install" && -n "$previous_version" ]]
fi

adb install -r roleta-tabuleiro.apk
after=$(package_info)
new_version=$(sed -nE 's/^[[:space:]]*versionCode=([0-9]+).*$/\1/p' <<< "$after")
[[ "$new_version" == "$GITHUB_RUN_NUMBER" ]]
adb shell am start -W -n "$package/.MainActivity"
adb shell pidof "$package"

if [[ -f "$previous" ]]; then
  preserved=$(sed -nE 's/^[[:space:]]*firstInstallTime=(.*)$/\1/p' <<< "$after")
  [[ "$first_install" == "$preserved" && "$new_version" -ge "$previous_version" ]]
  echo "Atualização sobre a instalação existente verificada: $previous_version -> $new_version."
fi
