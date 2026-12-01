// Pictogram poses, set B (format: see js/figure.js). Coordinates were computed with forward/inverse
// kinematics (local generator dev/poses-b/gen.py, gitignored) so every bone keeps its length across frames.
// Proportions: torso 35, neck->head 12, upper arm 18, forearm 15, thigh 26, shin 26, foot 10.
// Side views face right; N = near limb (solid), F = far limb (faded).
// Front/back views (sumo-squat, curtsy-lunge, standing-abduction, side-squat-walk, butterfly) use N for the
// figure's right-hand side of the picture. lying-twist is drawn from above onto a mat (box prop).
export const POSES_B = {
  'squat': {
    // Seitenansicht: aufrecht stehen -> Po nach hinten unten, Brust raus, Arme nach vorn
    frames: [
      { // stehen
        head: [101.3, 12.5], neck: [100.5, 24.5], hip: [100.5, 59.5],
        elbowN: [103.6, 42.2], handN: [108.3, 56.5], elbowF: [101.8, 42.5], handF: [104.9, 57.1],
        kneeN: [106.4, 84.8], footN: [100, 110], toeN: [110, 110],
        kneeF: [104.7, 85.2], footF: [97, 110], toeF: [107, 110],
      },
      { // Kniebeuge: Oberschenkel fast parallel, Knie über den Zehen, Fersen am Boden
        head: [114.7, 43.1], neck: [109.1, 53.7], hip: [86.6, 80.5],
        elbowN: [127, 52.5], handN: [142, 51.4], elbowF: [127.1, 54], handF: [142.1, 54.3],
        kneeN: [111.8, 86.8], footN: [100, 110], toeN: [110, 110],
        kneeF: [111.4, 88.3], footF: [97, 110], toeF: [107, 110],
      },
    ],
  },
  'sumo-squat': {
    // Frontansicht: breiter Stand, Fußspitzen nach außen -> tief runter, Knie nach außen über die Zehen
    frames: [
      { // breiter Stand, Hände vor der Brust
        head: [100, 19.5], neck: [100, 31.5], hip: [100, 66.5],
        elbowN: [115, 41.4], handN: [100.6, 45.5], elbowF: [85, 41.4], handF: [99.4, 45.5],
        kneeN: [117.4, 85.9], footN: [127, 110], toeN: [134, 110.5],
        kneeF: [82.6, 85.9], footF: [73, 110], toeF: [66, 110.5],
      },
      { // Sumo-Kniebeuge: Oberkörper aufrecht, Knie zeigen nach außen
        head: [100, 34], neck: [100, 46], hip: [100, 81],
        elbowN: [115, 55.9], handN: [100.6, 60], elbowF: [85, 55.9], handF: [99.4, 60],
        kneeN: [125.8, 84], footN: [127, 110], toeN: [134, 110.5],
        kneeF: [74.2, 84], footF: [73, 110], toeF: [66, 110.5],
      },
    ],
    tempo: 1.1,
  },
  'squat-pulse': {
    // Seitenansicht: unten in der Kniebeuge bleiben und klein auf und ab federn
    frames: [
      { // tief unten
        head: [115.2, 41.4], neck: [109.6, 52], hip: [87.1, 78.8],
        elbowN: [118, 67.9], handN: [129.8, 58.6], elbowF: [116.3, 68.7], handF: [129, 60.7],
        kneeN: [111.8, 86.8], footN: [100, 110], toeN: [110, 110],
        kneeF: [111.3, 88.3], footF: [97, 110], toeF: [107, 110],
      },
      { // nur ein kleines Stück hoch (nicht ganz aufrichten)
        head: [111.4, 32.5], neck: [106.7, 43.5], hip: [86.6, 72.2],
        elbowN: [115.1, 59.4], handN: [127, 50.2], elbowF: [113.4, 60.2], handF: [126.1, 52.2],
        kneeN: [108.9, 85.6], footN: [100, 110], toeN: [110, 110],
        kneeF: [108.3, 86.6], footF: [97, 110], toeF: [107, 110],
      },
    ],
    tempo: 0.5,
  },
  'reverse-lunge': {
    // Seitenansicht, abwechselnd: ein Bein weit nach hinten setzen, hinteres Knie Richtung Boden, zurück in den Stand, dann das andere Bein
    frames: [
      { // linkes Bein hinten (Knie schwebt knapp über dem Boden)
        head: [91.7, 29.7], neck: [90.4, 41.6], hip: [88, 76.5],
        elbowN: [82.6, 57.8], handN: [92, 69.5], elbowF: [80.7, 56.7], handF: [90, 68.5],
        kneeN: [80.8, 101.5], footN: [54.8, 102.4], toeN: [61.3, 110],
        kneeF: [112.9, 84.1], footF: [111, 110], toeF: [121, 110],
      },
      { // Stand, Hände an der Hüfte
        head: [113.6, 12], neck: [113, 24], hip: [113, 59],
        elbowN: [106.9, 40.9], handN: [117, 52], elbowF: [104.8, 40], handF: [115, 51],
        kneeN: [118.5, 84.4], footN: [114, 110], toeN: [124, 110],
        kneeF: [117, 84.7], footF: [111, 110], toeF: [121, 110],
      },
      { // anderes Bein hinten
        head: [94.7, 29.7], neck: [93.4, 41.6], hip: [91, 76.5],
        elbowN: [85.6, 57.8], handN: [95, 69.5], elbowF: [83.7, 56.7], handF: [93, 68.5],
        kneeN: [115.9, 84.1], footN: [114, 110], toeN: [124, 110],
        kneeF: [83.8, 101.5], footF: [57.8, 102.4], toeF: [64.3, 110],
      },
    ],
    tempo: 1.1,
  },
  'curtsy-lunge': {
    // Rückenansicht, abwechselnd: ein Bein schräg hinter das andere setzen und beide Knie beugen (wie ein Hofknicks)
    frames: [
      { // Bein kreuzt schräg nach hinten, hinteres Knie Richtung Boden
        head: [97, 27], neck: [97, 39], hip: [97, 74],
        elbowN: [108.1, 53.2], handN: [106, 68], elbowF: [85.9, 53.2], handF: [88, 68],
        kneeN: [93, 99], footN: [69, 105], toeN: [69, 110],
        kneeF: [79.5, 88.9], footF: [91, 110], toeF: [86, 110],
      },
      { // hüftbreiter Stand, Hände an der Hüfte
        head: [100, 14], neck: [100, 26], hip: [100, 61],
        elbowN: [111.1, 40.2], handN: [109, 55], elbowF: [88.9, 40.2], handF: [91, 55],
        kneeN: [106.6, 85.1], footN: [109, 110], toeN: [114, 110],
        kneeF: [93.4, 85.1], footF: [91, 110], toeF: [86, 110],
      },
      { // andere Seite
        head: [103, 27], neck: [103, 39], hip: [103, 74],
        elbowN: [114.1, 53.2], handN: [112, 68], elbowF: [91.9, 53.2], handF: [94, 68],
        kneeN: [120.5, 88.9], footN: [109, 110], toeN: [114, 110],
        kneeF: [107, 99], footF: [131, 105], toeF: [131, 110],
      },
    ],
    tempo: 1.1,
  },
  'split-squat': {
    // Seitenansicht: Füße bleiben in Schrittstellung stehen, gerade runter und hoch wie ein Fahrstuhl
    frames: [
      { // oben in Schrittstellung, hintere Ferse angehoben
        head: [99.2, 19.2], neck: [97.9, 31.1], hip: [95.5, 66],
        elbowN: [90.1, 47.3], handN: [99.5, 59], elbowF: [88.2, 46.2], handF: [97.5, 58],
        kneeN: [113.4, 84.8], footN: [120, 110], toeN: [130, 110],
        kneeF: [79.5, 86.5], footF: [58.4, 101.7], toeF: [64, 110],
      },
      { // unten: vorderes Knie über dem Knöchel, hinteres Knie Richtung Boden
        head: [98.7, 32.2], neck: [97.4, 44.1], hip: [95, 79],
        elbowN: [89.6, 60.3], handN: [99, 72], elbowF: [87.7, 59.2], handF: [97, 71],
        kneeN: [120.5, 84], footN: [120, 110], toeN: [130, 110],
        kneeF: [81.8, 101.4], footF: [55.9, 104.1], toeF: [64, 110],
      },
    ],
  },
  'wall-sit': {
    // Seitenansicht: Rücken flach an der Wand, Knie 90°, Hände auf den Oberschenkeln - halten
    frames: [
      { // Wandsitzen
        head: [85, 37.3], neck: [82.5, 49], hip: [82.5, 84],
        elbowN: [86, 66.7], handN: [94.5, 79], elbowF: [81.3, 67], handF: [91.5, 78],
        kneeN: [108.5, 84], footN: [108.5, 110], toeN: [118.5, 110],
        kneeF: [108.5, 84.2], footF: [105.5, 110], toeF: [115.5, 110],
      },
    ],
    props: [{ type: 'wall', x: 72 }],
  },
  'standing-kickback': {
    // Seitenansicht: Hände an der Wand, Oberkörper leicht vor, gestrecktes Bein nach hinten oben drücken
    frames: [
      { // Stand an der Wand
        head: [113.8, 13.9], neck: [109.6, 25.2], hip: [100, 58.8],
        elbowN: [122.5, 37.7], handN: [137.5, 37], elbowF: [122.6, 37.7], handF: [137.5, 39],
        kneeN: [105.4, 84.2], footN: [102, 110], toeN: [112, 110],
        kneeF: [103.4, 84.6], footF: [98, 110], toeF: [108, 110],
      },
      { // Bein gestreckt nach hinten, Fuß geflext, Po fest
        head: [113.8, 13.9], neck: [109.6, 25.2], hip: [100, 58.8],
        elbowN: [122.5, 37.7], handN: [137.5, 37], elbowF: [122.6, 37.7], handF: [137.5, 39],
        kneeN: [82.6, 78.1], footN: [65.2, 97.4], toeN: [72.6, 104.1],
        kneeF: [103.4, 84.6], footF: [98, 110], toeF: [108, 110],
      },
    ],
    tempo: 0.9,
    props: [{ type: 'wall', x: 143 }],
  },
  'standing-abduction': {
    // Frontansicht: eine Hand an der Wand, aufrecht stehen, das äußere gestreckte Bein seitlich anheben
    frames: [
      { // Stand, Hand an der Wand
        head: [100, 11.6], neck: [100, 23.6], hip: [100, 58.6],
        elbowN: [111.1, 37.8], handN: [109, 52.6], elbowF: [86.7, 35.7], handF: [72.5, 40.6],
        kneeN: [105.3, 84.1], footN: [107, 110], toeN: [112, 110],
        kneeF: [94.7, 84.1], footF: [93, 110], toeF: [88, 110],
      },
      { // äußeres Bein seitlich gehoben, Oberkörper bleibt aufrecht
        head: [96.9, 11.6], neck: [97.3, 23.6], hip: [98.5, 58.6],
        elbowN: [108.6, 37.6], handN: [107.5, 52.6], elbowF: [87.4, 38.6], handF: [72.5, 40.6],
        kneeN: [114.5, 79.1], footN: [130.5, 99.6], toeN: [134.5, 96.5],
        kneeF: [92.9, 84], footF: [93, 110], toeF: [88, 110],
      },
    ],
    tempo: 0.9,
    props: [{ type: 'wall', x: 67 }],
  },
  'side-squat-walk': {
    // Frontansicht: in der halben Hocke bleiben, seitlich auftippen und nachziehen
    frames: [
      { // halbe Hocke, Füße hüftbreit
        head: [88, 27], neck: [88, 39], hip: [88, 72],
        elbowN: [103, 48.9], handN: [88.6, 53], elbowF: [73, 48.9], handF: [87.4, 53],
        kneeN: [103.8, 87.3], footN: [100, 110], toeN: [105, 110.5],
        kneeF: [72.2, 87.3], footF: [76, 110], toeF: [71, 110.5],
      },
      { // ein großer Schritt zur Seite
        head: [98, 27], neck: [98, 39], hip: [98, 72],
        elbowN: [113, 48.9], handN: [98.6, 53], elbowF: [83, 48.9], handF: [97.4, 53],
        kneeN: [113, 88.1], footN: [120, 110], toeN: [125, 110.5],
        kneeF: [83, 88.1], footF: [76, 110], toeF: [71, 110.5],
      },
      { // anderer Fuß zieht nach
        head: [108, 27], neck: [108, 39], hip: [108, 72],
        elbowN: [123, 48.9], handN: [108.6, 53], elbowF: [93, 48.9], handF: [107.4, 53],
        kneeN: [123.8, 87.3], footN: [120, 110], toeN: [125, 110.5],
        kneeF: [92.2, 87.3], footF: [96, 110], toeF: [91, 110.5],
      },
    ],
    tempo: 0.8,
  },
  'prone-leg-lift': {
    // Seitenansicht, Bauchlage, Stirn auf den Händen: abwechselnd ein gestrecktes Bein anheben
    frames: [
      { // ein Bein gestreckt angehoben
        head: [138.5, 100.5], neck: [127, 104.1], hip: [92, 105],
        elbowN: [144.5, 108.1], handN: [135, 107.5], elbowF: [143, 106.6], handF: [134, 106],
        kneeN: [67.3, 97], footN: [42.5, 88.9], toeN: [32.8, 86.5],
        kneeF: [66, 105.7], footF: [40, 106.4], toeF: [30.1, 107.8],
      },
      { // beide Beine abgelegt
        head: [138.5, 100.5], neck: [127, 104.1], hip: [92, 105],
        elbowN: [144.5, 108.1], handN: [135, 107.5], elbowF: [143, 106.6], handF: [134, 106],
        kneeN: [66, 104.5], footN: [40, 104.1], toeN: [30.1, 105.5],
        kneeF: [66, 105.7], footF: [40, 106.4], toeF: [30.1, 107.8],
      },
      { // anderes Bein angehoben
        head: [138.5, 100.5], neck: [127, 104.1], hip: [92, 105],
        elbowN: [144.5, 108.1], handN: [135, 107.5], elbowF: [143, 106.6], handF: [134, 106],
        kneeN: [66, 104.5], footN: [40, 104.1], toeN: [30.1, 105.5],
        kneeF: [67, 97.8], footF: [42, 90.7], toeF: [32.2, 88.6],
      },
    ],
  },
  'bird-dog': {
    // Seitenansicht, Vierfüßler: abwechselnd gegenüberliegenden Arm und Bein lang ausstrecken, Rücken bleibt gerade
    frames: [
      { // Bein und gegenüberliegender Arm lang
        head: [144.4, 78.5], neck: [132.4, 77.6], hip: [98, 84],
        elbowN: [129.8, 95.4], handN: [133.4, 110], elbowF: [150, 73.9], handF: [164.7, 70.8],
        kneeN: [72, 83.1], footN: [46, 82.2], toeN: [46.5, 90.2],
        kneeF: [96, 109.9], footF: [70, 109.9], toeF: [61.5, 109.9],
      },
      { // Vierfüßlerstand
        head: [144.4, 78.5], neck: [132.4, 77.6], hip: [98, 84],
        elbowN: [129.8, 95.4], handN: [133.4, 110], elbowF: [128.5, 95.2], handF: [130.9, 110],
        kneeN: [98, 110], footN: [72, 110], toeN: [63.5, 110],
        kneeF: [96, 109.9], footF: [70, 109.9], toeF: [61.5, 109.9],
      },
      { // andere Seite
        head: [144.4, 78.5], neck: [132.4, 77.6], hip: [98, 84],
        elbowN: [150, 73.9], handN: [164.7, 70.8], elbowF: [128.5, 95.2], handF: [130.9, 110],
        kneeN: [98, 110], footN: [72, 110], toeN: [63.5, 110],
        kneeF: [72, 83.5], footF: [46, 83.1], toeF: [46.6, 91.1],
      },
    ],
    tempo: 1.2,
  },
  'kneeling-hip-thrust': {
    // Seitenansicht, Kniestand: Po Richtung Fersen schieben, dann Hüfte kraftvoll nach vorn bis zum aufrechten Kniestand
    frames: [
      { // Po zurück Richtung Fersen, Oberkörper leicht vor
        head: [107.6, 53.1], neck: [102.7, 64], hip: [85.2, 94.4],
        elbowN: [86.9, 72.5], handN: [89.2, 87.4], elbowF: [86.3, 71.4], handF: [87.2, 86.4],
        kneeN: [106, 110], footN: [80, 110], toeN: [71.5, 110],
        kneeF: [104, 110], footF: [78, 110], toeF: [69.5, 110],
      },
      { // Hüfte nach vorn, Po fest anspannen
        head: [106.2, 37.1], neck: [106.6, 49.1], hip: [107.8, 84.1],
        elbowN: [101.4, 66.3], handN: [111.8, 77.1], elbowF: [99.2, 65.5], handF: [109.8, 76.1],
        kneeN: [106, 110], footN: [80, 110], toeN: [71.5, 110],
        kneeF: [104, 110], footF: [78, 110], toeF: [69.5, 110],
      },
    ],
    tempo: 1,
  },
  'figure-four': {
    // Seitenansicht, Rückenlage: einen Knöchel aufs andere Knie legen, das untere Bein sanft zur Brust ziehen
    frames: [
      { // Figur-4-Dehnung
        head: [59.4, 102.6], neck: [71, 105.1], hip: [106, 106],
        elbowN: [83.4, 92], handN: [98.4, 92.4], elbowF: [82.6, 91.3], handF: [97.4, 93.9],
        kneeN: [120.2, 88.6], footN: [94.5, 85], toeN: [92.4, 77.3],
        kneeF: [100.2, 80.7], footF: [125.7, 75.7], toeF: [124.1, 67.9],
      },
    ],
  },
  'childs-pose': {
    // Seitenansicht: Po Richtung Fersen, Oberkörper auf den Oberschenkeln, Stirn am Boden, Arme lang nach vorn
    frames: [
      { // Kindhaltung
        head: [130.4, 103], neck: [119, 102.3], hip: [84.1, 99.8],
        elbowN: [135.8, 108.8], handN: [150.7, 109.6], elbowF: [134.5, 111.4], handF: [149.2, 108.6],
        kneeN: [108, 110], footN: [82, 110], toeN: [73.5, 110],
        kneeF: [106, 110], footF: [80, 110], toeF: [71.5, 110],
      },
    ],
  },
  'hip-flexor-stretch': {
    // Seitenansicht, Halbkniestand: hinteres Knie am Boden, Hüfte sanft nach vorn schieben, Oberkörper aufrecht
    frames: [
      { // Hüftbeuger-Dehnung (hinteres Bein)
        head: [87.1, 38.6], neck: [87.1, 50.6], hip: [88.9, 85.6],
        elbowN: [82.3, 68], handN: [92.9, 78.6], elbowF: [80.1, 67.2], handF: [90.9, 77.6],
        kneeN: [80, 110], footN: [54, 110], toeN: [45.5, 110],
        kneeF: [114.9, 84.1], footF: [117, 110], toeF: [127, 110],
      },
    ],
  },
  'knees-to-chest': {
    // Seitenansicht, Rückenlage: beide Knie umfassen und sanft zur Brust ziehen
    frames: [
      { // Knie zur Brust, Hände an den Schienbeinen
        head: [59.4, 102.6], neck: [71, 105.1], hip: [106, 106],
        elbowN: [88.5, 100.7], handN: [94.5, 86.9], elbowF: [87.7, 98.4], handF: [96.5, 86.2],
        kneeN: [86.7, 88.6], footN: [112.1, 83.2], toeN: [116.7, 76.6],
        kneeF: [87.6, 87.6], footF: [113.3, 83.5], toeF: [118.2, 77.2],
      },
    ],
  },
  'butterfly': {
    // Frontansicht, Sitz: Fußsohlen zusammen, Knie sinken nach außen, langer Rücken, Hände halten die Füße
    frames: [
      { // Schmetterling
        head: [100, 62], neck: [100, 74], hip: [100, 103],
        elbowN: [109.1, 89.5], handN: [108, 104.5], elbowF: [90.9, 89.5], handF: [92, 104.5],
        kneeN: [125.2, 96.7], footN: [104, 107.5],
        kneeF: [74.8, 96.7], footF: [96, 107.5],
      },
    ],
  },
  'happy-baby': {
    // Seitenansicht, Rückenlage: Knie weit Richtung Achseln, Fußsohlen zur Decke, Hände halten die Fußgelenke
    frames: [
      { // Happy Baby
        head: [59.4, 102.6], neck: [71, 105.1], hip: [106, 106],
        elbowN: [78.9, 88.9], handN: [82.9, 74.5], elbowF: [80.5, 89.8], handF: [84.9, 75.5],
        kneeN: [84.4, 91.5], footN: [84.4, 65.5], toeN: [74.4, 65.5],
        kneeF: [85.5, 90], footF: [84.6, 64], toeF: [74.6, 64.4],
      },
    ],
  },
  'lying-twist': {
    // Ansicht von oben auf die Matte: Rückenlage, Arme zur Seite, beide Knie zu einer Seite sinken lassen, Kopf zur anderen Seite
    frames: [
      { // Liegende Drehung
        head: [50.2, 65], neck: [61, 70], hip: [96, 70],
        elbowN: [61, 88], handN: [61, 103], elbowF: [61, 52], handF: [61, 37],
        kneeN: [108.2, 93], footN: [134.2, 93.9], toeN: [141.2, 93.9],
        kneeF: [111.3, 91], footF: [137.2, 89.2], toeF: [144.2, 88.5],
      },
    ],
    props: [{ type: 'box', x: 22, y: 26, w: 156, h: 80 }],
  },
};
