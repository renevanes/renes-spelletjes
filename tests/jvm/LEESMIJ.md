# Java-tests

`org/json/` is een kleine, gewone uitvoering van org.json (overgenomen uit `renevanes/renes-tools`, `tests/jvm/org/json`):
de `android.jar` heeft alleen lege stubs ("Stub!"), en de tests van de kern (`kern/tests/jvm`) gebruiken JSON. De
workflow Checks compileert de app en de kern en draait die tests (`.github/workflows/checks.yml`).
