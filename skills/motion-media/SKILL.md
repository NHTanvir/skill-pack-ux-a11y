---
name: motion-media
description: Add animation, video, audio and carousels that people can pause, hear or read, and that respect reduced motion. Use for CSS or JavaScript animation, autoplay, carousels, video players and podcasts.
---

# Motion and media

## Motion

```css
@media (prefers-reduced-motion: no-preference) {
  .card { transition: transform 200ms ease-out; }
}
```

- Put movement inside `prefers-reduced-motion: no-preference`, so that the still version is the default. With scripts, ask `matchMedia("(prefers-reduced-motion: reduce)")` before you start. Level AAA asks for this (2.3.3), and it costs little.
- Anything that starts by itself, moves for more than five seconds and sits next to other content needs a button to pause, stop or hide it (2.2.2). That covers carousels, tickers, background video and animated illustrations. Reduced motion alone is not that button.
- Nothing flashes more than three times in one second (2.3.1).
- A feature that reacts to shaking or tilting the device also has a button, and can be switched off (2.5.4).

## Video and audio

- Recorded video with speech needs captions (1.2.2): `<track kind="captions" src="talk.en.vtt" srclang="en" label="English">`. Automatic captions need a person to correct them.
- If the picture shows something that the sound doesn't tell, add an audio description (1.2.5).
- Audio without video needs a transcript (1.2.1).
- Sound that starts by itself and lasts more than three seconds needs a way to stop it or turn it down (1.4.2). Better: no autoplay with sound.
- Use the native `controls`. For your own player, all buttons need names and keyboard support.

## Check

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/ --only media
```

It sees `<video>`, `<audio>`, `<marquee>` and `<blink>`. It doesn't see CSS or script animation, embedded players, or whether captions are correct. Check those by hand.
