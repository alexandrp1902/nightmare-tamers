/* Append-only avatar cosmetics. Existing 240x250 SVG layers, rig and gear are owned by index.html. */
(() => {
  'use strict';
  const ink = '#342839', skin = '#a1b2c3';
  const path = (d, fill, stroke = 'none', w = 0) =>
    '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const line = (d, stroke, w = 1.8) => path(d, 'none', stroke, w);
  const ellipse = (cx, cy, rx, ry, fill, stroke = 'none', w = 0) =>
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
  const pair = (a, b) => a + '<g transform="translate(240 0) scale(-1 1)">' + (b ?? a) + '</g>';
  // All facial silhouettes and ears share the original rig contour and footprint.
  const head = ellipse(66, 91, 10, 15, skin, ink, 2) + ellipse(174, 91, 10, 15, skin, ink, 2) +
    path('M70 66 Q80 37 120 37 Q166 38 173 73 L175 98 Q172 129 143 141 Q122 150 101 142 Q69 130 67 99Z', skin, ink, 3);
  const eye = (d, x, y, rx, ry, color = '#443039', lid = '', irisX = x) =>
    path(d, '#fff4df', '#563845', 1.45) + ellipse(irisX, y, rx, ry, color) +
    ellipse(irisX + 1, y - ry * .45, 1.4, 1.25, '#fff8eb') + (lid ? line(lid, ink, 2.1) : '');
  const brows = (a, b, thick = 2.3, color = '#513144') => pair(line(a, color, thick), b ? line(b, color, thick) : undefined);
  const cheeks = (color, rx = 7, ry = 3.7) => '<g data-avatar-blush="true" opacity=".42">' + pair(ellipse(86, 105, rx, ry, color)) + '</g>';
  const smile = (d, color = '#7b394e', w = 2.25) => line(d, color, w);
  const openSmile = (d, teeth, color = '#6f3147') => path(d, color, '#693144', 1.3) + path(teeth, '#fff1d7');
  const round = (color = '#4f3940') =>
    eye('M87 89 Q89 79 99 79 Q109 79 110 89 Q109 97 99 98 Q90 98 87 89Z', 99, 89.5, 4.7, 6.3, color, 'M87 89 Q89 79 99 79 Q107 79 110 87');
  const almond = (color, y = 90) =>
    eye('M87 90 Q96 80 109 86 Q103 96 91 94Z', 100, y, 4.4, 4.9, color, 'M86 89 Q96 80 109 86');
  const wide = (color) =>
    eye('M86 89 Q91 81 101 82 Q108 83 112 89 Q102 98 91 94Z', 99, 89, 5.2, 5.4, color, 'M86 89 Q95 78 111 87');
  const lashes = (d) => line(d, '#3c293c', 2.1);

  // Facial choices mix freely with any skin tone, hair or hat. Descriptors refer to the artwork, not an ethnicity.
  const faceEntries = [
    ['Лучистый взгляд', head +
      brows('M90 75 Q97 69 108 72') + pair(round('#62445a') + lashes('M88 86 Q84 85 82 81 M90 82 L87 78')) +
      line('M116 102 Q121 98 126 102', '#925349') + smile('M109 114 Q120 122 131 113') +
      line('M114 121 Q120 124 126 121', '#bf7370', 1.35)],
    ['Ямочки и улыбка', head +
      brows('M88 74 Q97 70 108 73', 'M88 74 Q97 69 109 74', 3.5) + pair(wide('#513b4c')) +
      line('M115 101 Q117 98 120 100 Q124 98 127 102', '#824941') +
      openSmile('M105 112 Q119 115 134 110 Q133 124 120 125 Q108 125 105 112Z', 'M107 113 Q119 116 132 111 L130 116 Q118 120 109 116Z') +
      pair(line('M101 111 q-3 1 -4 4', '#9b5555', 1.6))],
    ['Мягкий мечтательный взгляд', head +
      brows('M90 76 Q98 72 107 75', '', 1.85) + pair(almond('#4a3745') + lashes('M88 89 L84 86')) +
      line('M116 103 Q121 100 125 103', '#8f544c', 1.6) + smile('M110 115 Q121 121 130 114', '#865063', 2.25) +
      pair(ellipse(67, 102, 2.5, 3, '#e4ae66', '#684052', 1.1))],
    ['Ровные брови и полуулыбка', head +
      brows('M89 75 Q96 72 108 74', 'M88 74 Q96 70 107 73', 3.1, '#47303c') +
      pair(eye('M88 89 Q95 81 109 86 Q104 94 94 94Z', 100, 88.8, 4.8, 4.5, '#403440', 'M88 89 Q94 82 109 86')) +
      line('M119 96 Q118 101 115 104 Q120 106 124 103', '#874e49', 1.6) +
      smile('M109 115 Q117 118 132 111', '#66433e', 2.45)],
    ['Озорные веснушки', head + cheeks('#d28368') +
      brows('M90 73 Q99 68 108 73', 'M89 76 Q98 71 106 74', 3.0) +
      pair(round('#3e6156'), wide('#3e6156')) +
      line('M116 102 Q122 98 126 102', '#875347', 1.5) +
      pair(ellipse(82, 102, 1.4, 1.2, '#914d46') + ellipse(87, 105, 1.4, 1.2, '#914d46') + ellipse(92, 102, 1.35, 1.2, '#914d46')) +
      openSmile('M109 113 Q120 116 133 111 Q132 122 122 124 Q113 123 109 113Z', 'M111 114 Q121 117 131 112 L129 116 Q121 119 113 117Z')],
    ['Смешливые глаза', head + cheeks('#b46769', 8.3, 3.9) +
      brows('M88 76 Q96 69 107 74', '', 2.35) +
      pair(line('M87 91 Q96 82 109 90 M88 91 L83 89', '#3e2b3c', 2.8)) +
      line('M113 102 Q118 99 120 101 Q122 99 127 102', '#824d46', 1.75) +
      openSmile('M106 110 Q121 117 134 111 Q131 126 120 127 Q111 126 106 110Z', 'M109 112 Q121 118 132 112 L130 117 Q120 120 111 116Z')],
    ['Спокойный взгляд', head +
      brows('M87 74 Q97 69 109 73', 'M89 74 Q100 70 110 75', 3.5, '#432e3b') +
      pair(wide('#423747')) + line('M115 99 Q111 103 115 105 Q120 107 126 105 Q129 104 127 101', '#985b4e', 1.65) +
      smile('M108 116 Q119 113 133 116', '#69423e', 2.6) +
      line('M116 120 L125 120', '#956050', 1.4)],
    ['Большие внимательные глаза', head +
      brows('M90 73 Q98 69 106 71', 'M88 73 Q98 68 107 71', 2.3) +
      pair(eye('M87 89 Q88 79 97 78 Q108 78 111 86 Q111 97 101 98 Q90 98 87 89Z', 99.5, 89, 5, 6.8, '#493646', 'M87 89 Q88 80 97 78 Q106 78 110 84') +
        lashes('M89 84 L85 80 M92 81 L90 77')) +
      line('M116 102 q5 -4 10 0', '#8e534b', 1.55) +
      smile('M112 115 Q121 120 129 114', '#7c394a', 2.25)],
    ['Подмигивание', head +
      brows('M90 74 Q98 69 106 73', 'M87 75 Q97 72 109 74', 2.25) +
      pair(round('#594250') + lashes('M88 85 L85 81 M91 81 L88 77'),
        line('M88 90 Q99 83 109 91', ink, 2.8) + lashes('M88 90 L84 88')) +
      line('M116 103 Q121 100 126 103', '#925349', 1.55) +
      smile('M109 116 Q121 123 133 111', '#7b454c', 2.5)],
    ['Спокойные глаза в очках', head +
      brows('M88 73 L110 73', 'M89 74 Q99 71 110 74', 3.3, '#42303a') +
      pair(eye('M90 90 Q94 83 100 83 Q107 83 110 90 Q104 96 95 95Z', 100, 90, 4.7, 5.3, '#34464d')) +
      pair(ellipse(98.5, 89.5, 18, 17, 'none', '#43616e', 3)) +
      line('M116 87 Q120 83 124 87 M80 87 L67 83 M160 87 L173 83', '#43616e', 2.9) +
      line('M116 100 Q116 104 121 105 Q124 104 126 102', '#88554a', 1.65) +
      smile('M110 114 Q118 116 131 114', '#6d453e', 2.4)],
  ];
  const hairOutline = (d) => path(d, skin, ink, 3);
  const strands = (d, c = '#d1a58d', w = 2) => '<g opacity=".48">' + line(d, c, w) + '</g>';
  const hairEntries = [
    ['Косы с лентами', [
      hairOutline('M61 116 Q50 102 56 80 Q46 35 82 23 Q118 11 148 24 Q184 34 184 78 Q192 104 183 116 Q184 129 172 140 Q163 140 159 130 Q151 128 155 117 L163 93 L146 72 L92 72 L72 94 L79 119 Q83 130 75 133 Q70 143 62 140 Q53 133 61 116Z'),
      hairOutline('M58 76 Q53 34 90 25 Q109 20 121 29 Q141 19 160 33 Q177 44 180 75 L171 88 Q148 75 123 49 Q110 67 90 68 Q76 69 66 90Z') +
      strands('M65 58 Q84 31 109 35 M134 35 Q158 34 172 62 M60 110 L70 117 L61 126 M174 109 L163 117 L176 126') +
      pair(line('M60 132 L73 132', '#e6a587', 4.1)),
    ]],
    ['Плотные завитки', [
      hairOutline('M56 78 Q43 68 53 53 Q43 39 65 34 Q61 18 84 20 Q90 8 106 15 Q120 5 133 14 Q150 9 156 20 Q173 18 176 33 Q193 34 186 50 Q199 64 183 81 L171 112 Q146 132 111 128 Q77 128 60 107Z'),
      hairOutline('M55 76 Q48 62 62 56 Q51 46 66 41 Q65 26 82 31 Q89 18 105 28 Q123 14 133 27 Q150 20 158 34 Q174 28 177 44 Q188 44 180 59 L174 83 Q166 66 151 61 Q140 52 127 59 Q117 48 105 61 Q94 49 82 62 Q71 59 66 89Z') +
      strands('M66 50 q8 -9 14 -1 M85 41 q10 -11 17 -1 M109 40 q10 -13 19 -1 M134 43 q10 -9 17 2 M156 51 q11 -8 16 4 M74 58 q6 -5 11 -1 M129 52 q7 -5 13 -1', '#b77f6d', 2.6),
    ]],
    ['Высокий хвост', [
      hairOutline('M139 39 Q146 13 167 15 Q190 14 196 36 Q201 56 184 80 Q194 104 179 121 Q186 103 169 90 Q151 71 155 48 L121 42Z') +
      strands('M170 23 Q190 35 183 57 Q172 80 180 95'),
      hairOutline('M62 71 Q58 34 96 23 Q140 12 168 39 Q178 52 176 71 L169 86 Q154 70 146 55 Q126 60 118 48 Q104 72 84 69 Q74 80 67 89Z') +
      strands('M68 57 Q81 28 110 29 M130 28 Q153 25 168 50') + line('M159 34 Q172 33 176 43', '#e6a587', 4.1),
    ]],
    ['Прямые до плеч', [
      hairOutline('M57 113 Q46 94 52 65 Q54 31 77 22 Q90 15 120 16 Q166 13 183 53 Q190 80 186 109 L191 134 Q159 146 138 133 Q118 142 98 134 Q75 143 52 134Z'),
      hairOutline('M56 74 Q56 36 84 25 Q106 16 120 26 Q142 18 162 32 Q177 41 183 75 L173 107 L172 88 L161 62 Q139 60 120 45 Q107 67 83 68 L72 89 L65 108Z') +
      strands('M64 65 Q70 34 103 27 M137 30 Q160 34 173 62 M61 98 L60 124 M180 96 L183 125', '#d0a890', 2.1),
    ]],
    ['Короткая с пробором', [
      '',
      hairOutline('M62 72 Q55 55 72 36 Q89 20 124 23 Q159 24 174 48 L178 67 L169 80 Q158 66 145 65 Q136 58 129 49 Q110 71 82 66 L72 90Z') +
      strands('M68 56 Q86 32 118 33 M142 36 Q162 42 167 54', '#bb866c', 2.4),
    ]],
    ['Волнистые локоны', [
      hairOutline('M55 113 Q44 99 56 87 Q44 76 52 58 Q60 26 91 20 Q118 10 142 19 Q174 20 186 58 Q196 77 183 88 Q194 101 185 112 Q196 121 187 133 Q166 143 154 131 L83 130 Q68 143 50 133 Q47 124 55 113Z'),
      hairOutline('M58 78 Q49 58 72 40 Q75 26 98 24 Q111 20 124 29 Q146 19 163 37 Q176 45 182 71 L174 86 Q157 77 152 62 Q137 63 124 49 Q109 70 89 67 Q77 68 65 92Z') +
      strands('M65 57 Q80 36 106 33 M136 32 Q153 33 171 57 M58 99 Q65 109 54 120 M180 94 Q174 103 183 115', '#d4a693'),
    ]],
  ];
  const hatShape = (d, color) => path(d, color, ink, 3);
  const hatEntries = [
    ['Берет', hatShape('M54 56 Q50 29 82 21 Q106 16 128 19 Q157 15 174 33 Q183 41 178 58 Q110 48 57 70Z', '#9a5268') +
      line('M114 21 L120 13 M59 63 Q118 49 173 56', '#d99498', 3.3) + line('M82 33 Q101 27 119 27', '#cb7e89', 2.8)],
    ['Кепка с козырьком', hatShape('M59 64 Q62 25 103 18 Q155 11 175 56 Q112 49 60 69Z', '#4e718c') +
      hatShape('M65 65 Q122 49 168 54 Q192 55 197 63 Q196 70 174 72 Q128 65 68 72Z', '#385e76') +
      line('M77 60 Q123 51 167 58 M105 24 Q95 37 91 52', '#86a9aa', 2.6)],
    ['Тканевая повязка', hatShape('M57 60 Q109 38 178 47 L184 60 Q116 53 58 73Z', '#9976a0') +
      line('M62 63 Q119 47 174 53', '#e5b0bc', 2.6) + hatShape('M165 52 Q166 39 179 33 Q184 45 175 55 Q187 44 196 50 Q191 62 175 61Z', '#ad79a1')],
    ['Шапка с ушками', hatShape('M61 67 Q57 56 62 48 L61 24 Q64 17 71 21 L91 35 Q120 24 145 33 L164 17 Q172 14 175 26 L179 48 Q184 55 182 64 Q116 54 61 68Z', '#6a698e') +
      path('M68 28 L79 37 L68 42Z M167 23 L155 35 L168 39Z', '#d89ba5') +
      line('M65 62 Q121 46 176 58', '#b4a6bb', 4.1)],
    ['Косынка', hatShape('M57 71 Q58 34 83 25 Q129 10 167 34 Q179 46 182 66 L169 73 Q151 49 119 48 Q87 47 68 77Z', '#537e79') +
      path('M172 65 Q189 63 193 72 Q184 75 189 87 Q176 83 169 72Z', '#639c8c', ink, 2.3) +
      line('M66 59 Q94 31 126 34 Q149 37 163 50', '#a4c9a7', 2.5) +
      line('M82 45 l3 -3 M98 39 l4 -2 M116 36 l4 0 M136 38 l4 2 M153 43 l4 3', '#d1dfb1', 3.4)],
    ['Пиратская треуголка', hatShape('M43 48 Q66 61 70 35 Q91 22 112 20 Q143 19 167 33 Q175 56 197 48 L188 72 Q151 67 120 56 Q89 67 52 72Z', '#3b3b53') +
      line('M47 51 Q59 59 71 52 M53 67 Q87 62 120 52 Q153 62 187 67 M170 52 Q180 59 193 51', '#d2ae72', 3.3) +
      ellipse(120, 35, 10, 9, '#e9dbba', '#3d3040', 1.35) +
      path('M114 40 L126 40 L125 46 L115 46Z', '#e9dbba') +
      pair(ellipse(116, 34, 2.7, 3, '#413144')) + path('M120 37 L118 40 L122 40Z', '#413144')],
  ];
  // All face details are optional paper-doll overlays, including when a hood covers the hairstyle.
  // Non-graphic costume marks use the same outline weights, confined to the original head.
  const heroMask = (color, trim, d) => '<path fill-rule="evenodd" d="' + d +
    ' M83 88 Q98 78 112 87 Q101 99 86 94Z M128 87 Q142 78 157 88 L154 94 Q139 99 128 87Z" fill="' +
    color + '" stroke="' + ink + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    line('M69 80 Q91 69 117 76 M123 76 Q149 69 171 80', trim, 2.2);
  const bandana = (cloth, fold, stitch) =>
    path('M68 99 Q82 109 101 105 L121 97 L138 104 Q156 109 173 99 L171 125 Q155 141 122 145 Q88 139 70 124Z', cloth, ink, 2.2) +
    line('M73 104 Q95 115 121 103 Q147 115 168 104 M81 122 Q103 127 122 139 Q140 127 161 122', fold, 2.1) +
    line('M90 128 Q106 132 121 140 Q137 132 152 128', stitch, 1.35);
  const surgicalMask = (color, crease, edge) =>
    pair(line('M69 97 Q79 100 85 106 M70 111 Q77 124 87 126', '#d9d8d0', 2.3)) +
    path('M81 105 Q102 104 120 98 Q139 104 159 105 L157 125 Q140 139 120 142 Q100 140 83 125Z',color,edge,1.7) +
    line('M86 112 Q120 117 154 112 M87 120 Q120 128 153 120 M91 128 Q120 138 149 128',crease,1.8) +
    line('M87 106 Q121 99 153 106', '#f1eee4', 1.3);
  const detailEntries = [
    ['Без украшения', ''],
    ['Шрам на щеке', line('M151 99 L143 109 L148 116', '#9e6758', 2.9) +
      line('M151 98 L142 109', '#ead0a7', .85)],
    ['Шрам у брови', line('M91 67 L97 83', '#a96758', 3.3) +
      line('M91 67 L96 80', '#efba94', 1.15)],
    ['Синяк под глазом', '<g opacity=".49">' + ellipse(143, 94, 18, 13, '#776781') +
      ellipse(145, 98, 13, 7, '#594e77') + '</g>'],
    ['Пиратская повязка', line('M64 77 L177 97', '#3d3038', 5.5) +
      path('M126 83 Q139 76 154 84 L158 93 Q153 104 141 104 Q129 103 125 96Z', '#40323e', ink, 2.5) +
      line('M129 85 Q140 81 152 86', '#87707b', 2)],
    ['Сердечко на щеке', path('M149 112 Q135 104 139 98 Q143 93 149 99 Q155 93 159 98 Q163 104 149 112Z', '#ce5778', '#823b5a', 1.5)],
    ['Звёздочка на щеке', path('M150 95 L153 102 L161 102 L155 107 L157 115 L150 110 L143 115 L145 107 L139 102 L147 102Z', '#ecc275', '#956b59', 1.45)],
    ['Кошачий грим', path('M114 102 Q120 98 126 102 L120 109Z', '#493444', ink, .8) +
      pair(line('M87 107 L105 111 M85 112 L104 115 M88 118 L104 117', '#4a3847', 2.1)) +
      line('M120 109 L120 113 M112 113 Q117 119 120 113 Q124 119 130 112', '#4a3847', 1.8)],
    ['Маска ночного героя', heroMask('#796499','#b1a5d5',
      'M65 81 L86 70 Q105 66 120 76 Q135 66 154 70 L175 81 L167 99 Q144 112 120 101 Q96 112 73 99Z')],
    ['Лазурная маска героя', heroMask('#447e92','#94cbda',
      'M65 81 L80 69 L102 73 L120 83 L138 73 L160 69 L175 81 L164 105 L144 102 L120 95 L96 102 L76 105Z')],
    ['Бандана · бордовая', bandana('#954e65','#d28b92','#f4c9b4')],
    ['Бандана · бирюзовая', bandana('#3f8581','#76b9b0','#b7e5d3')],
    ['Бандана · тёмно-синяя', bandana('#343e67','#7889a5','#b8c0d4')],
    ['Бандана · песочная', bandana('#bd925c','#e0b87c','#f1dbad')],
    ['Медицинская маска · голубая', surgicalMask('#9ad0df','#5b9cac','#608897')],
    ['Медицинская маска · белая', surgicalMask('#e0e5e5','#abbcc4','#83979f')],
  ];
  // Marks and masks are READY face styles in the existing face selector, not wearables or a new saved field.
  const paintedFaceStart = 7 + faceEntries.length;
  const paintedBases = [13, 10, 10, 10, 7, 9, 14, 13, 8, 10, 9, 13, 8, 10, 14];
  for(const [i,[label,overlay]] of detailEntries.slice(1).entries()){
    const base=faceEntries[paintedBases[i]-7][1];
    faceEntries.push([label,base+overlay]);
  }
  const skinEntries = [
    ['Светлый нейтральный', '#f0c3a6'],
    ['Тёплый оливковый', '#d9a375'],
    ['Глубокий ореховый', '#9b5d43'],
    ['Тёмный какао', '#744331'],
  ];
  // Art-directed examples change cosmetics only. Every component remains independently selectable.
  const presets = [
    ['Каре и мягкий взгляд', {face: 9, skin: 7, hair: 1, dye: 4, hat: 0}],
    ['Улыбка и завитки', {face: 8, skin: 9, hair: 5, dye: 1, hat: 0}],
    ['Косы и яркий взгляд', {face: 7, skin: 2, hair: 4, dye: 0, hat: 7}],
    ['Веснушки и берет', {face: 11, skin: 6, hair: 8, dye: 2, hat: 5}],
    ['Пробор и кепка', {face: 10, skin: 4, hair: 8, dye: 1, hat: 6}],
    ['Локоны и косынка', {face: 14, skin: 8, hair: 9, dye: 0, hat: 9}],
    ['Пират', {face: 20, skin: 3, hair: 8, dye: 0, hat: 10}],
    ['Кошачий грим', {face: 23, skin: 7, hair: 2, dye: 4, hat: 8}],
  ];
  // A stronger shadow color keeps new nose/mouth lines legible on deeper complexion swatches.
  // Legacy faces are rendered on the original path and never use this palette.
  function deepenFaceContrast(markup, skinIndex){
    if(![5,8,9].includes(skinIndex))return markup;
    const shades={'#925349':'#47272c','#824941':'#46282a','#8f544c':'#46282a','#874e49':'#45262a','#875347':'#4a292b',
      '#824d46':'#45262a','#985b4e':'#4a282c','#8e534b':'#45262a','#88554a':'#4a282c',
      '#7b394e':'#3d2330','#865063':'#412635','#783846':'#40242d','#66433e':'#422728',
      '#69423e':'#3d272a','#6d453e':'#412829','#7c394a':'#40242e','#7b454c':'#3c242e'};
    return markup.replace(/#[0-9a-f]{6}/gi,c=>shades[c]??c);
  }
  globalThis.NightmareAvatarAppearance = Object.freeze({faceEntries, hairEntries, hatEntries, skinEntries, paintedFaceStart, deepenFaceContrast, presets});
})();
