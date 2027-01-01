# 02 - Script

## Formula
```
[hook]    Kapag [simpleng gawin], [malaking benepisyo].                          3-5 s
[p1]      Pero [the problem].                                 -> shown failing on screen
[f1]      Kaya [the fix, step by step]. Parang [simile].      -> shown being built / working
[t1]      Yan ang tinatawag na [ENGLISH TERM].                -> the term pops up as a pill
[p2] [f2] [t2] ...  the next loop: its problem is caused by the previous fix, so the chain never stalls
[payoff]  real numbers: litro, piso, oras, buwan, porsyento (only checked ones; your own math = "Tantiya")
[cta]     Kung susubukan mo ito, siguraduhin mo [one safety warning].
[outro]   At ganyan kung paano ... [last line that flows straight into the hook]
```
- 2nd person ("ikaw"): the viewer is the one doing it.
- Taglish: Tagalog sentences, English technical terms. One English term per loop, always said in English.
- A real number in almost every loop (1 metro, 10 PM - 6 AM, 3-4 bawat m²).
- Pace about 2.6 words per second (AI Taglish voices read 2.5-2.7).

## Length guide
| Length | Words | Loops |
|---|---|---|
| 30 s | about 75 | 1 (+ hook, outro) |
| 1 min | about 155 | 2-3 |
| 2 min | about 310 | 4-5 |
| 3 min | about 460 | 6-7 |
Each loop is about 20-35 s. Count the loops the topic really has before you recommend a length.

## The seamless loop ending (important)
The video should loop so viewers don't notice it started again. That only works when:
1. The last line, read straight into the hook, sounds like ONE sentence.
   Good: `[outro] ...kaya maluwag ang hinga ng tilapia mo. Tandaan mo:` -> `[hook] Kapag pinaandar mo ang aerator sa tamang oras...`
   Good: `[outro] At ganyan kung paano tumatagal ang bubong mo, dahil` -> `[hook] kapag naka-strap ang truss, ...`
   Bad:  `...ang tilapia mo tuwing...` -> `Kapag pinaandar mo...` (does not connect: it just sounds cut off)
2. The hook still works as a first line for someone who has never seen the video.
3. No pause and no closing sound at the end: the voice stops about 0.2-0.3 s before the last frame.
4. The last frame has the same camera, sky and background sound as the first frame.
Write the hook and the last line FIRST, read them together, and show the join to the user with the script.

## Markers
Every line starts with its marker: `[hook] [p1] [f1] [t1] [p2] [f2] [t2] ... [payoff] [cta] [outro]`.
- `script_marked.txt`: one marker per line. `script_vo.txt`: the same words without markers, for the voice.
- `tools/align_words.py` copies the markers onto the spoken words, so `T['p2']` = the time the [p2] line starts.
- Numbers: write them as words in `script_vo.txt` if the voice reads digits badly ("walong libo't apat na raan"),
  and as digits in `script_marked.txt` so captions show "8,400" (align keeps whisper's digits; overlays.py JOIN fixes splits).

## Before showing the script
- Count words and estimate seconds (words / 2.6). Say both.
- Check every number against the facts list (RULE / COMMON PRACTICE / ROUGH GUIDE / MY ESTIMATE).
- Every [p] must be something you can show failing, every [f] something you can show working.
- Show the loop join (last line + hook) separately.
