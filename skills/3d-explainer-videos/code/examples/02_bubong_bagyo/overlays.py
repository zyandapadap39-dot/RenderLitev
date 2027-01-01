# Caption + label settings for this video. Read by tools/composite.py.
# Available here: T['p1'] (start of a [marker]), w('p1', 'word', nth=0) (start of a word inside a marker), END, words.

# Yellow caption words: the English terms and the key numbers
HI = {'uplift', 'edge', 'zone', 'purlin', 'clip', 'hurricane', 'strap', 'continuous', 'load', 'path', 'washer', 'truss',
      'eaves', 'beam', 'galvanized', 'steel', 'overhang', 'signal', '4', '5', '184', '185', '45', 'cm', 'km/h', 'metal'}

# Whisper wrote "km kada oras" as three words: show it as one caption
JOIN = [(('km', 'kada', 'oras'), 'km/h')]

# Top pills: (start, end, text, icon)   icons: bar | warn | clock | moon | sun | wind | cal | peso | money
PILLS = [
    (w('p1', 'malakas') - 0.05, T['f1'] - 0.05, 'Signal 4 na hangin', 'wind'),
    (T['t1'] - 0.05, T['p2'] - 0.05, 'UPLIFT', 'bar'),
    (T['t2'] - 0.05, T['p3'] - 0.05, 'EDGE ZONE', 'bar'),
    (T['t3'] - 0.05, T['p4'] - 0.05, 'PURLIN CLIP', 'bar'),
    (T['t4'] - 0.05, T['p5'] - 0.05, 'HURRICANE STRAP', 'bar'),
    (T['t5'] - 0.05, T['payoff'] - 0.05, 'CONTINUOUS LOAD PATH', 'bar'),
    (w('payoff', 'Signal') - 0.05, w('payoff', 'Signal', 1) - 0.1, 'Signal 4: 118–184 km/h', 'wind'),
    (w('payoff', 'Signal', 1) - 0.05, w('payoff', 'Kaya') - 0.05, 'Signal 5: 185+ km/h', 'wind'),
    (w('payoff', 'Kaya') - 0.05, T['cta'] - 0.05, 'Overhang ≤ 45 cm', 'bar'),
    (w('cta', 'bago') - 0.05, w('cta', 'huwag') - 0.05, 'Bago ang tag-ulan', 'cal'),
    (w('cta', 'huwag') - 0.05, T['outro'] - 0.05, 'Huwag umakyat kapag mahangin', 'warn'),
]
