# Natürliche Stimme (Supertonic 3)

Diese Dateien sind das Sprachmodell **Supertonic 3** von **Supertone, Inc.** in der int8-Fassung
[soniqo/Supertonic-3-ONNX-INT8](https://huggingface.co/soniqo/Supertonic-3-ONNX-INT8)
(Stand 11f5965fd0bc7dfb191a16d83772fc658a3c03d8, abgeleitet von
[Supertone/supertonic-3](https://huggingface.co/Supertone/supertonic-3), Paper arXiv:2503.23108).

Lizenz: **BigScience OpenRAIL-M**, siehe `LICENSE`. Die Nutzungsbeschränkungen der Lizenz (Anhang A) gelten
auch für alle, die OpenLab nutzen: zum Beispiel keine Nachahmung echter Personen ohne deren Zustimmung und
keine Täuschung darüber, dass eine Stimme maschinell erzeugt ist.

Von OpenLab geändert: `onnx/vector_estimator.onnx` ist in zwei Teile (`.1`, `.2`) geteilt, die App setzt sie beim
Laden wieder zusammen. Die zehn Stimmprofile aus `voice_styles/*.json` stehen als Float32-Zahlen in `stimmen.bin`
(je Stimme 50×256 Werte style_ttl, dann 8×16 Werte style_dp; Reihenfolge F1–F5, M1–M5).

OpenLab lädt diese Dateien nur, wenn jemand unter „Stimme“ die natürliche Stimme lädt. Gerechnet wird auf dem Gerät.
