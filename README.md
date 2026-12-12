# Colour Mapping for Safelight

A [Safelight](https://github.com/anthonyreimche/SafeLight) extension that moves
one photo's colour palette and its spread of tones onto another: pick a photo
whose colours you like as the colour source, then match other photos to it. The
method follows Reinhard et al., "Color transfer between images" (2001).

Needs Safelight 3.2.10 or later.

## How to use it

1. Open the photo whose colours you want in Develop and press **Use as
   source**. The photo is taken as it shows, its own Colour Mapping included. Safelight remembers it as the colour source for every photo, in
   every window, until you set another.
2. Open a photo you want to change and press **Match to source**. The photo is
   analyzed and the transfer switches on, as one undo step.
3. To match many photos at once, select them in the Library, right-click and
   choose **Match to colour source**.

With [Reference View](https://github.com/anthonyreimche/Reference-View)
showing a reference photo beside the open one, **Match to reference** does
both steps at once: it takes the reference, as its saved edit shows it (its
own Colour Mapping included), as the colour source and matches the open photo
to it.

The source travels with each matched photo's edit, so Copy and Paste
Settings, presets, exports and virtual copies carry it. A virtual copy of a
matched photo keeps the match it was copied with. A pasted or preset source
has no effect on a photo until that photo is matched, even a photo matched
before, since the photo's own colours have to be analyzed for it first.

## The controls

- **The switch** in the panel's header turns the transfer on and off. While
  it is off the panel shows only the source and match buttons; Match to
  source switches it on.
- **Source Clusters** and **Target Clusters**: each cluster of colours the
  analysis found, drawn as a 3 × 3 block: the cluster's average colour in the
  centre, and its spread in each direction around it. Before a photo is
  matched, the source strip shows the colour source, and the target strip
  stays grey.
- **Use as source**: analyze this photo, as it shows, as the colour source.
- **Match to source**: analyze this photo and match it to the colour source.
  Hover it to see which photo that is.
- **Match to reference**: shown while Reference View shows a reference photo.
  Use the reference as the colour source and match this photo to it.
- **Clusters** (1 to 5, default 3): how many clusters of colour to find.
  Changing it, once you let go, clears this photo's source and target and
  switches the transfer off; use it before Use as source.
- **Dominance** (0 to 100, default 100): how clusters pair up.
  Low values pair the nearest colours, high values pair clusters that cover a
  similar share of their photo.
- **Equalization** (0 to 100, default 50): how much of the source's spread of
  tones the photo takes on.

Colour Mapping works after the tone mapping, on the image as it looks, so set
the tone of both photos first. It can't be used inside masks.

## Languages

From 1.3.0, on Safelight 3.2.11 or newer, the panel, its tooltips, the Library's Match to colour source and its notices follow Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text; `locales/en.json` holds only the English plural forms. Undo's step names stay in English, because they are saved with the edit.

## Licence and credit

GPL-3.0-or-later. The maths is a port of darktable's color mapping module
(colormapping.c, Copyright (C) 2013-2026 darktable developers) and its
bilateral grid (bilateral.c, Copyright (C) 2016-2026, and bilateral.h,
Copyright (C) 2012-2023, darktable developers), GPL-3.0-or-later. The
bilateral grid runs in Safelight's own bilateral pass.
docs/SPEC.md has the port notes.

## Development

```
npm run check       # typecheck, build, unit tests
npm run test:gpu    # the stage on the real renderer, in a SafeLight checkout
npm run reference   # rebuild test/reference/vectors.json (needs gcc)
npm run update-types
```
