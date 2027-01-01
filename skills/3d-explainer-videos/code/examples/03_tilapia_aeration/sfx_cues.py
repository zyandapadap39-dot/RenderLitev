# Sound-effect cues for this video. Read by tools/mix_sfx.py.
# Available here: T['p1'] (start of a [marker]), w('p1', 'word', nth=0), DUR, cue(file, at, length, gain_dB, fade_in, fade_out),
# bed(file, start, end, gain_dB) for a looping background. Files live in audio/sfx/ (missing files are skipped).
#
# Where the files come from:
#   python tools/make_sfx.py <project>/audio/sfx   makes: pop-a/b, click-soft-a/b, whoosh-short-a, hammer, bolt, powerdown, bubbles, meter
#   generated with ElevenLabs sound effects (or take them from your own library). Prompts (the first five were used for this video):
#     paddlewheel.mp3  "Paddlewheel aerator churning a fish pond: steady splashing water thrown by rotating paddles, low electric motor hum underneath, outdoors, continuous loop"
#     night.mp3        "Tropical night ambience by a farm pond: crickets and frogs chirping, very soft distant insects, calm, no wind, continuous loop"
#     gasp.mp3         "Fish gasping at the water surface of a pond: small quiet gulps, little mouth pops and tiny splashes, several fish, close up"
#     generator.mp3    "Small gasoline generator: pull-cord start, engine catches and runs at a steady putt-putt idle, outdoors"
#     pour.mp3         "Bucket of small live fish poured into a pond: water pouring splash with fish flapping, short"
#     pump.mp3         "Water pump running and a hose gushing fresh water into a pond, steady pouring splash, outdoors"
#     ambience.mp3     "Calm tropical backyard daytime ambience: soft birds, light breeze in leaves, distant rooster, continuous loop"

# ambience: day yard vs night crickets/frogs, switching with the sky (same cuts as shots.py)
t_sagabi = w('p1', 'sa', 1); t_parang1 = w('f1', 'Parang'); t_brown = w('p5', 'brown'); t_paand5 = w('f5', 'paanda')
NIGHT = [(T['p1'], t_parang1), (T['p5'], T['payoff'])]
DAY = [(0.0, T['p1']), (t_parang1, T['p5']), (T['payoff'], DUR)]
for a, b in DAY: bed('ambience.mp3', a, b, -16)
for a, b in NIGHT: bed('night.mp3', a, b, -14)
# paddlewheel churn while the aerator runs (same ON windows as shots.py)
for a, b in [(0.0, T['p1']), (w('f1', 'paddlewheel') - 0.2, w('f2', 'Sa')), (T['p3'], t_brown + 1.0), (t_paand5 + 0.2, DUR)]:
    bed('paddlewheel.mp3', a, b, -12, 0.4, 0.8)
# gasping fish at the surface
for a, b, g in [(T['p1'] + 0.2, t_sagabi, -9), (T['p3'] + 0.3, T['f3'], -15), (w('p4', 'Kulang'), T['f4'], -11), (T['f5'], w('f5', 'Kapag'), -9)]:
    cue('gasp.mp3', a, b - a, g, 0.2, 0.3)
# O2 bubbles coming back
for t, g in [(w('hook', 'hindi') + 0.1, -16), (w('f1', 'sumasama'), -12), (w('f2', 'lumot'), -14), (w('f2', 'Libreng'), -15)]:
    cue('bubbles.wav', t, None, g)
# DO meter digits stepping down / up
for t in [w('p1', 'Pagdating') + 0.38, w('p1', 'araw', 1), w('p1', 'halos') - 0.3, w('p1', 'ubos'),
          w('payoff', 'oxygen'), w('payoff', 'lagpas'), w('payoff', 'tatlo'), w('payoff', '5')]:
    cue('click-soft-a.wav', t, None, -15)
cue('meter.wav', T['p2'] + 0.4, None, -14, 0.1, 0.3)                     # kWh disc spinning
cue('pop-a.wav', w('p2', '8'), None, -11)                                # bill pops up
cue('bolt.wav', w('f2', 'mula'), None, -10)                              # timer dial turned
cue('click-soft-b.wav', w('f2', 'umaga') + 0.05, None, -8)               # dial clicks into place
cue('whoosh-short-a.wav', w('p3', 'sulok') + 0.05, None, -14)            # corner flow draws
cue('whoosh-short-a.wav', w('f3', 'gitna') + 0.1, None, -10)             # aerator slides to the middle
cue('whoosh-short-a.wav', w('f3', 'Iikot'), None, -12)                   # full-pond flow draws
cue('pour.mp3', w('p4', 'dinagdagan') - 0.25, None, -7)                  # fingerlings poured
for k in range(4):                                                       # density fish row by row
    cue('pop-a.wav', w('f4', 'tatlo') + (w('f4', 'tilapia') - w('f4', 'tatlo')) * k / 3, None, -15)
    cue('pop-a.wav', w('f4', 'Lima') + (w('f4', 'sampu') + 0.3 - w('f4', 'Lima')) * k / 3, None, -15)
cue('pop-b.wav', w('f4', 'malakas'), None, -10)                          # second aerator appears
cue('powerdown.wav', t_brown - 0.05, None, -8)                           # brownout
cue('pump.mp3', w('f5', 'magpasok'), w('f5', 'at') - w('f5', 'magpasok'), -10, 0.2, 0.3)
cue('whoosh-short-a.wav', w('f5', 'huwag'), None, -15)                   # feed sack pulled back
cue('generator.mp3', t_paand5 - 0.6, T['payoff'] - t_paand5 + 0.6, -10, 0.0, 0.6)
cue('pop-a.wav', w('payoff', '2'), None, -11)                            # 2,800 bill
cue('click-soft-a.wav', w('payoff', '8'), None, -10)                     # 8,400 struck out
for word in ('ito', 'siguraduhin', 'naka', 'GROUND'):                    # ground rod hammered in
    cue('hammer.wav', w('cta', word) - 0.02, 0.22, -9, 0, 0.05)
cue('click-soft-b.wav', w('cta', 'takip') + 0.28, None, -9)              # motor cover lands
cue('click-soft-a.wav', w('cta', 'dito') + 0.03, None, -8)               # breaker
cue('click-soft-b.wav', w('cta', 'kuryente') + 0.33, None, -7)           # lid shuts
PILL_T = [T['p1'] + 0.3, t_sagabi, T['t1'], T['p2'], w('p2', '8'), w('f2', 'mula'), T['t2'], T['t3'], w('f4', 'tatlo'), w('f4', 'Lima'),
          T['t4'], w('p5', 'ala'), T['t5'], w('payoff', 'target'), w('payoff', '2'), w('cta', 'dahil')]
for t in PILL_T: cue('pop-b.wav', t - 0.05, None, -15)                   # label pills
