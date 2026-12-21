#!/usr/bin/env bash
# Java compileert (app + kern) en de JVM-tests van de kern slagen. Gebruikt door Checks en Kern bijwerken.
# Nodig: ANDROID_HOME met een platform (op de GitHub-runner al aanwezig).
set -euo pipefail
JAR="$ANDROID_HOME/platforms/android-36/android.jar"
[ -f "$JAR" ] || JAR="$(ls -d "$ANDROID_HOME"/platforms/android-* | grep -E '/android-[0-9]+$' | sort -V | tail -1)/android.jar"
rm -rf build/classes build/test
mkdir -p build/classes build/test
javac -nowarn --release 8 -encoding UTF-8 -cp "$JAR" -d build/classes $(find app/src/main/java kern/java -name '*.java')
for f in build/classes/nl/rene/*/*.class; do javap -v "$f" | grep -q "<no name>" && { echo "anonieme klasse: $f"; exit 1; }; done
javac -nowarn -encoding UTF-8 -source 8 -target 8 -cp "build/classes:$JAR" -d build/test $(find kern/tests/jvm -name '*.java')
for t in $(cd kern/tests/jvm && find . -name '*Test.java' | sed 's|^\./||; s|\.java$||; s|/|.|g'); do
  java -cp "build/test:build/classes:$JAR" "$t" || { echo "✗ $t"; exit 1; }
done
echo "✓ Java en kern-tests in orde"
