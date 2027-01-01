# Sound-effect cues for this video. Read by tools/mix_sfx.py.
# Available here: T['p1'] (start of a [marker]), w('p1', 'word', nth=0), DUR, cue(file, at, length, gain_dB, fade_in, fade_out),
# bed(file, start, end, gain_dB) for a looping background. Files live in audio/sfx/ (missing files are skipped).
#
# Where the files come from:
#   python tools/make_sfx.py <project>/audio/sfx   makes: pop-a/b, click-soft-a/b, whoosh-short-a, hammer, bolt, chain, driver, impact-bass
#   generated with ElevenLabs sound effects (or take them from your own library). Suggested prompts:
#     wind.mp3      "Strong typhoon wind gusting around a house, howling, continuous loop"
#     rattle.mp3    "Loose corrugated metal roof sheet rattling and flapping in strong wind"
#     creak.mp3     "Wooden roof truss creaking and straining under force, slow groan"
#     ambience.mp3  "Calm tropical backyard daytime ambience: soft birds, light breeze in leaves, distant rooster, continuous loop"

# storm windows, same as shots.py
t_parang2 = w('f2', 'Parang')
STORM = sorted([(2.66, T['f1']), (T['p2'], T['f2']), (t_parang2, T['t2']), (T['p3'], T['f3']),
                (T['p4'], T['f4']), (T['p5'], T['f5']), (T['payoff'], T['cta'])])
mg = []
for a, b in STORM:
    if mg and a <= mg[-1][1] + 0.05: mg[-1][1] = max(mg[-1][1], b)
    else: mg.append([a, b])

cue('ambience.mp3', 0.0, DUR, -15, 0.3, 0.8, True)                          # calm yard bed under everything
for a, b in mg:                                                              # typhoon wind only while it storms
    cue('wind.mp3', max(0, a - 0.3), b - a + 0.6, -7, 0.5, 0.6, True)
cue('rattle.mp3', w('p1', 'Hinihila'), T['f1'] - w('p1', 'Hinihila'), -6, 0.05, 0.25)       # hero sheet flaps (nails only)
cue('driver.wav', w('f1', 'washer') + 0.4 - 1.08, None, -9)                  # hero screw drives in, click when seated
cue('whoosh-short-a.wav', w('f1', 'umaangat') - 0.15, None, -9)              # wing lifts
cue('rattle.mp3', w('p2', 'Doon'), T['f2'] - w('p2', 'Doon'), -6, 0.05, 0.25)              # eave corner sheet flaps
p0, p1 = w('f2', 'Mas'), w('f2', 'purlin')
for i in range(9):                                                           # edge-zone screws pop in sheet by sheet
    cue('click-soft-a.wav', p0 + (p1 - p0) * i / 8, None, -11)
cue('whoosh-short-a.wav', w('f2', 'bumabaliktad') - 0.1, None, -7)          # umbrella flips
cue('creak.mp3', w('p3', 'bubunutin') - 0.1, T['f3'] - w('p3', 'bubunutin'), -6, 0.05, 0.3)  # purlin pulls off the truss
cue('click-soft-b.wav', w('f3', 'clip') + 0.12, None, -7)                    # hero clip lands
cue('pop-a.wav', w('f3', 'bawat'), None, -12)                                # the other clips appear
cue('click-soft-a.wav', w('f3', 'kahoy') + 0.1, None, -8)                    # metal screw pulls out of wood
cue('creak.mp3', w('p4', 'hihilahin') - 0.1, T['f4'] - w('p4', 'hihilahin'), -5, 0.05, 0.3)  # whole truss lifts off the wall
cue('click-soft-b.wav', w('f4', 'strap') + 0.22, None, -6)                   # hero strap seats
cue('pop-b.wav', w('f4', 'bawat'), None, -12)                                # the other straps appear
cue('hammer.wav', w('f4', 'ipako') + 0.15, 0.6, -6, 0, 0.08)                 # two nails
cue('bolt.wav', w('f4', 'ibolt') - 0.04, None, -7)                           # bolt turns
cue('creak.mp3', w('p5', 'pader') - 0.1, T['f5'] - w('p5', 'pader'), -6, 0.05, 0.3)          # the house lifts
cue('impact-bass.wav', w('p5', 'aangat') - 0.3, 1.2, -12, 0, 0.4)       # base crack
for word in ('yero', 'purlin', 'truss', 'beam', 'poste', 'pundasyon'):        # load path lights up link by link
    cue('pop-a.wav', w('f5', word), None, -13)
cue('chain.wav', w('f5', 'pinakamahinang') + 0.2, None, -12)                  # weak link snaps, links fall
cue('pop-a.wav', w('payoff', '45'), None, -11)                               # 45 cm dimension
cue('whoosh-short-a.wav', w('cta', 'huwag') + 0.1, None, -11)               # ladder slides away
PILL_T = [w('p1', 'malakas'), T['t1'], T['t2'], T['t3'], T['t4'], T['t5'], w('payoff', 'Signal'), w('payoff', 'Signal', 1),
          w('payoff', 'Kaya'), w('cta', 'bago'), w('cta', 'huwag')]
for t in PILL_T: cue('pop-b.wav', t - 0.05, None, -15)                       # label pills
