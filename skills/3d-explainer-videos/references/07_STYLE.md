# 07 - Style

## Picture
- Bright, stylised low-poly 3D, warm sun with soft shadows, blue sky, light depth of field.
- One hero object per shot, big in the frame (at least 1/3 of the height on a phone).
- Failures are clear and a little dramatic (the roof lifts, fish gasp, a spark), fixes are built step by step.
- X-ray cutaways and see-through materials show what is inside; whatever flows inside glows a little.
- The channel name is printed on props in the world.

## Camera grammar (9:16)
- A cut every 3-6 s, on a marker or a key word.
- Slow push-in or slow orbit during a shot; quick but smooth move (0.4-0.8 s) when the story jumps.
- Close-up for small details (a screw, a dial, a fish's mouth); wide establishing shot for the hook and the outro.
- Keep the middle 70% of the height for the action: captions sit at 66% height, pills near the top.

## Captions (tools/composite.py)
- One word at a time, centred at 66% of the height, heavy font (Segoe UI Black / Arial Black), white with a dark outline
  and soft shadow, popping in at 1.14x over 4 frames. English terms and key numbers in yellow (255, 210, 30).
- Shown until the next word; hidden in pauses longer than 0.35 s.

## Pills (label tags)
- White rounded pill near the top with dark text and a small icon; slides down and fades in over 7 frames.
- One for each English term ("AERATION"), plus time/place/number pills when they help ("Alas-5 ng umaga", "Target: 5 mg/L").
- Your own calculations start with "Tantiya:".

## Make it your own (so your channel does not look like everyone else's)
- Caption colour: `YELLOW` in tools/composite.py; outline/shadow in `caption_img()`.
- Pill colours, icon colours and position: `pill_img()` and the `118` (top offset) in composite.py.
- Fonts: put your own `black.ttf` / `semibold.ttf` in `code/fonts/` (tools/common.py prefers them).
- World palette: the `M[...]` colours in `build_materials()` (roof, soil, grass, sky, sun colour).
- Signature prop: give your brand a recurring object (a sign, a mascot crate, a branded toolbox) in every video.
