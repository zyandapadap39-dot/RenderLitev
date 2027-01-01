# Caption + label settings for this video. Read by tools/composite.py.
# Available here: T['p1'] (start of a [marker]), w('p1', 'word', nth=0) (start of a word inside a marker), END, words.

# Yellow caption words: the English terms and the key numbers (compared without case and punctuation)
HI = {'aeration', 'photosynthesis', 'water', 'circulation', 'stocking', 'density', 'emergency', 'oxygen', 'paddlewheel',
      'aerator', 'generator', 'naka-ground', '5', '3', '8,400', '2,800', 'alas-5', 'alas-10', 'alas-6', 'alas-3', 'milligrams'}

# Whisper sometimes splits one spoken word into two. Join them back the way the script writes them.
JOIN = [(('ala', '5'), 'alas-5'), (('alas', '10'), 'alas-10'), (('ala', '6'), 'alas-6'), (('ala', 'stres'), 'alas-3'),
        (('8', '400'), '8,400'), (('2', '800'), '2,800'), (('paanda', 'rin'), 'paandarin'), (('mag', 'brown', 'out'), 'mag-brownout'),
        (('naka', 'ground'), 'naka-ground'), (('madaling', 'araw'), 'madaling-araw'), (('muna', 'ng'), 'munang')]

# Top pills: (start, end, text, icon)   icons: bar | warn | clock | moon | sun | wind | cal | peso | money
PILLS = [
    (T['p1'] + 0.3, w('p1', 'sa', 1) - 0.05, 'Alas-5 ng umaga', 'clock'),
    (w('p1', 'sa', 1), w('p1', 'pero', 1) - 0.05, 'Gabi: walang araw', 'moon'),
    (T['t1'] - 0.05, T['p2'] - 0.05, 'AERATION', 'bar'),
    (T['p2'], w('p2', '8') - 0.05, 'Tanghali, bukas pa rin', 'sun'),
    (w('p2', '8') - 0.05, T['f2'] - 0.05, 'Tantiya: 1 hp, 24 oras', 'peso'),
    (w('f2', 'mula') - 0.05, w('f2', 'Sa') - 0.05, '10 PM – 6 AM', 'clock'),
    (T['t2'] - 0.05, T['p3'] - 0.05, 'PHOTOSYNTHESIS', 'bar'),
    (T['t3'] - 0.05, T['p4'] - 0.05, 'WATER CIRCULATION', 'bar'),
    (w('f4', 'tatlo') - 0.05, w('f4', 'Lima') - 0.05, '3–4 tilapia bawat m²', 'bar'),
    (w('f4', 'Lima') - 0.05, T['t4'] - 0.05, '5–10 bawat m²: mas malakas na aerator', 'bar'),
    (T['t4'] - 0.05, T['p5'] - 0.05, 'STOCKING DENSITY', 'bar'),
    (w('p5', 'ala') - 0.05, T['f5'] - 0.05, 'Alas-3 ng madaling-araw', 'clock'),
    (T['t5'] - 0.05, T['payoff'] - 0.05, 'EMERGENCY AERATION', 'bar'),
    (w('payoff', 'target') - 0.05, w('payoff', 'At') - 0.05, 'Target: 5 mg/L', 'bar'),
    (w('payoff', '2') - 0.05, T['cta'] - 0.05, 'Tantiya: 1 hp, 8 oras, ₱15.59/kWh', 'peso'),
    (w('cta', 'dahil') - 0.05, T['outro'] - 0.05, 'Naka-ground at may takip', 'warn'),
]
