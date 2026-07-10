# Blur Rise fixture matrix (PRD §20)

Default props; minimum duration (0.3s); recommended (0.8s); maximum (1.5s);
boundary blurStart=0 and blurStart=40; boundary distance=0 and 200.

Each fixture is rendered to lossless frame-000000.png ... under the canonical
toolchain before it may be marked exact. This primitive is `original`, so it is
not subject to the exact-port parity gate, but it still must pass determinism
(repeat-render) checks.
