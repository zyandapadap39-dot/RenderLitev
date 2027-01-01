# 05 - Voice and sound

## Voice
Ask the user: "Sariling boses o AI voice?"

**AI voice (ElevenLabs plugin, see 08_INSTALL.md)**
- List the voices (`creative_list_voices`) and let the user pick, or pick a calm male/female Taglish-capable voice
  and say which. Never invent a voice_id.
- Generate the WHOLE `script_vo.txt` in one take (`creative_generate_speech`); a second take only if the user wants to
  compare. Download the file to `audio/take1.mp3` (`curl -L -o audio/take1.mp3 "<download url>"`).
- Cost seen in practice: a take costs about as many credits as the script has characters
  (a 2-minute script of about 1,900 characters used about 1,900 credits). Check `account_get_usage` first.
- Never call a generation twice to "retry": each call is charged.
- Compare takes with numbers, not opinions: length (s), words per second, % of script words matched
  (from align_words), longest pause. Let the user choose.

**Own voice**
- Phone voice recorder, quiet room (closet or under a blanket works), phone 20-30 cm from the mouth, one take,
  re-read a sentence after a mistake (cut it later). Save as `audio/take1.mp3` or `.wav`.

## Word timings
```
python tools/transcribe.py projects/<p>/audio/take1.mp3 projects/<p>/audio/take1_words.json projects/<p>/script_vo.txt
python tools/align_words.py projects/<p>/audio/take1.mp3 projects/<p>/audio/take1_words.json projects/<p>/script_marked.txt projects/<p>/audio/vo.wav projects/<p>/audio/vo_words.json
```
- transcribe.py: faster-whisper `medium` on the CPU, Tagalog (`--lang en` for English). First run downloads the model.
- align_words.py: matches whisper's words to the script, copies the [markers] onto them, fixes spellings, trims the
  silence, normalises to -16 LUFS, and prints every marker with its start time. Check that list:
  each marker should start where that sentence starts.
- If whisper mishears the first seconds (common), cut them out (`ffmpeg -i take1.mp3 -t 6 hook.wav`), transcribe that
  piece again, and paste the corrected times into take1_words.json before aligning.
- Too long? `tools/cut_voice.py` keeps only chosen parts, cut in sentence pauses, and remaps the timings.

## Sound effects
A calm background bed + a sound on every visible action (water, click, creak, splash, motor, pop of a label).
Sources, in this order:
1. The user's own SFX library (ask where it is).
2. ElevenLabs sound effects (plugin): `creative_generate_in_flow` with `node_type: sfx`, one generation per sound,
   a clear prompt ("Paddlewheel aerator churning a fish pond: steady splashing, low motor hum, outdoors, loop").
   About 50 credits each. If it answers "Free generations are busy", do not retry in a loop: try again later or use 3.
3. `python tools/make_sfx.py projects/<p>/audio/sfx` makes pops, clicks, whoosh, bass hit, hammer, bolt ratchet,
   chain, power driver, power-down, bubbles and a meter whirr locally. Good for UI and mechanical moments.
   For natural sounds (wind, rain, water, animals) you can also shape a real recording in Python (filter, pitch,
   loop) - see the pump sound idea: splash band of a water recording + filtered noise.

## The cue list (sfx_cues.py)
```python
bed('ambience.mp3', 0.0, DUR, -15)                         # background under everything
cue('click-soft-a.wav', w('f2', 'umaga') + 0.05, None, -8)  # on the word: dial clicks into place
cue('pour.mp3', w('p4', 'dinagdagan') - 0.25, None, -7)     # a little before the word, so the sound lands on it
for t in pill_times: cue('pop-b.wav', t - 0.05, None, -15)  # every label pill
```
- Use the SAME time windows as shots.py (day/night, machine on/off) so sound and picture agree.
- Gains are dB after each file is normalised to -20 LUFS: beds -12 to -16, actions -6 to -11, small UI -13 to -16.

## Mix targets (mix_sfx.py measures and prints them)
| What | Target |
|---|---|
| Final mix | -14 to -15 LUFS integrated, true peak under -1 dBFS |
| Voice (before mix) | about -16 LUFS |
| SFX bed | 9-15 dB under the voice, ducked lightly while the voice speaks |
| Music | none by default (voice + SFX); if the user wants music, 18-22 dB under the voice |

You cannot hear the result: report the numbers and list the moments to listen to (with times), e.g.
"0:28-0:39 the paddlewheel starts, then the meter and the bill pop".
