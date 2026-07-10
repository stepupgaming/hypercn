# saas-launch-trailer

**Kind:** composition · **Provenance:** original

## Purpose
A complete SaaS launch trailer built from `product-hero`, `kinetic-headline`,
and `final-call-to-action` scenes.

## Slots
- `productName` (text, <= 46)
- `tagline` (text, <= 120)
- `cta` (text, <= 24)

## Example specification
```yaml
schemaVersion: 1
video: { id: gemmy-launch, width: 1080, height: 1920, fps: 30 }
scenes:
  - id: introduction
    use: product-hero
    content: { eyebrow: Introducing, headline: Gemmy Studio, description: Autonomous production. }
  - id: hook
    use: kinetic-headline
    content: { headline: Build the pipeline }
  - id: conclusion
    use: final-call-to-action
    content: { headline: Build the entire pipeline., action: Start creating. }
```

## How to build
```
hfm create --from spec.yaml --output ./out
```
