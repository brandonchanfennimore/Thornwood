// Thornwood — game engine (shared by server and browser)
(function (root) {
  'use strict';

  const TERRAINS = ['meadow', 'marsh', 'grove'];
  // ---------- maps ----------
  // Each map has its own clearings, paths, river, starting clearings and one special rule.
  // river: the clearing-to-clearing river paths; riverIn / riverOut: where the river enters and leaves the board (for drawing).
  const R = (name, terrain, slots, x, y) => ({ name, terrain, slots, x, y });
  const BIG_FRAME = { x: -280, y: -192, w: 1560, h: 1160 };
  const MAPS = {
    autumn: {
      name: 'Autumn Thornwood', rule: null, ruleText: 'The classic map. No special rule.',
      regions: [
        R('Oakhollow', 'grove', 2, 120, 110), R('Fernbank', 'marsh', 1, 350, 85), R('Thistledown', 'meadow', 2, 590, 105), R('Brambleside', 'grove', 1, 860, 100),
        R('Mossmere', 'marsh', 2, 215, 300), R('Stonecrop', 'meadow', 2, 450, 275), R('Reedwater', 'marsh', 2, 690, 290), R('Hazelden', 'meadow', 1, 905, 330),
        R('Willowmere', 'grove', 2, 100, 520), R('Cloverfield', 'meadow', 1, 330, 495), R('Mirefen', 'marsh', 1, 570, 470), R('Ashgrove', 'grove', 2, 830, 540),
        R('Lowmeadow', 'meadow', 2, 480, 640),
      ],
      edges: [[0, 1], [0, 4], [1, 2], [1, 4], [1, 5], [2, 3], [2, 5], [2, 6], [3, 6], [3, 7], [4, 5], [4, 8], [4, 9], [5, 6], [5, 9], [5, 10], [6, 7], [6, 10], [6, 11], [7, 11], [8, 9], [9, 10], [9, 12], [10, 11], [10, 12], [11, 12]],
      river: [[1, 5], [4, 5], [5, 10], [6, 10], [10, 12]], riverIn: { x: 330, y: -14, to: 1 }, riverOut: { from: 12, x: 470, y: 780 },
      starts: { badger: 0, rabbit: 3, owl: 8, otter: 12, fox: 2, hedgehog: 4, frog: 10, mole: 9 }, rabbit2: 7,
    },
    spring: {
      name: 'Blossom Vale', rule: 'blossom', ruleText: 'Blossoms: in meadow season, gain 2 victory points at the end of your turn for each blossoming clearing you rule.',
      regions: [
        R('Dewmeadow', 'meadow', 2, 150, 100), R('Primrose Hill', 'grove', 1, 420, 90), R('Larkspur Rise', 'meadow', 2, 680, 100), R('Cherry Orchard', 'grove', 2, 885, 250),
        R('Frogspawn Pool', 'marsh', 2, 115, 318), R('Bluebell Hollow', 'grove', 1, 365, 290), R('Catkin Ford', 'marsh', 2, 625, 300), R('Cowslip Green', 'meadow', 1, 890, 450),
        R('Rainmere', 'marsh', 2, 220, 505), R('Tadpole Reach', 'marsh', 2, 480, 495), R('Hawthorn Lane', 'grove', 2, 735, 560), R('Buttercup Field', 'meadow', 2, 345, 670),
        R('Snowdrop Dell', 'meadow', 1, 580, 670),
      ],
      edges: [[0, 1], [0, 4], [1, 2], [1, 5], [2, 3], [2, 6], [3, 6], [3, 7], [4, 5], [4, 8], [5, 6], [5, 8], [5, 9], [6, 7], [6, 9], [6, 10], [7, 10], [8, 9], [8, 11], [9, 10], [9, 11], [9, 12], [10, 12], [11, 12]],
      river: [[4, 5], [5, 6], [6, 3], [6, 9], [9, 8]], riverIn: { x: -14, y: 420, to: 4 }, riverOut: { from: 3, x: 1010, y: 330 },
      starts: { badger: 0, rabbit: 11, owl: 8, otter: 3, fox: 6, hedgehog: 4, frog: 9, mole: 12 }, rabbit2: 1,
      blossoms: [5, 10],
    },
    summer: {
      name: 'Sunfire Steppe', rule: 'fair', ruleText: 'Summer Fair: whoever rules the Fairground draws 1 extra card at the end of their turn.',
      regions: [
        R('Sunridge', 'meadow', 2, 140, 110), R('Poppy Bank', 'meadow', 1, 400, 90), R('Haymow', 'grove', 2, 660, 95), R('Hornet Hollow', 'grove', 1, 900, 150),
        R('Dryreed Marsh', 'marsh', 2, 120, 350), R('Thornbrake', 'grove', 2, 330, 280), R('Fairground', 'meadow', 2, 520, 390), R('Lark Meadow', 'meadow', 2, 745, 300),
        R('Shallow Creek', 'marsh', 1, 920, 430), R('Sandy Bend', 'marsh', 2, 270, 565), R('Beehive Glade', 'grove', 1, 525, 625), R('Clover Patch', 'meadow', 2, 785, 575),
        R('Mill Pond', 'marsh', 2, 110, 670),
      ],
      edges: [[0, 1], [0, 4], [0, 5], [1, 2], [1, 5], [2, 3], [2, 7], [3, 7], [3, 8], [4, 5], [4, 9], [4, 12], [5, 6], [6, 7], [6, 9], [6, 10], [6, 11], [7, 8], [8, 11], [9, 10], [9, 12], [10, 11]],
      river: [[8, 11], [11, 10], [10, 9], [9, 12], [10, 6]], riverIn: { x: 1010, y: 300, to: 8 }, riverOut: { from: 12, x: -14, y: 770 },
      starts: { badger: 0, rabbit: 2, owl: 4, otter: 11, fox: 5, hedgehog: 3, frog: 8, mole: 10 }, rabbit2: 12,
      fair: 6,
    },
    winter: {
      name: 'Frostfell', rule: 'dens', ruleText: 'Snug dens: no battles can happen in the two den clearings.',
      regions: [
        R('Icicle Ridge', 'grove', 2, 150, 110), R('Snowberry Field', 'meadow', 1, 420, 100), R('Frostmere', 'marsh', 2, 690, 120), R('Pinecrest', 'grove', 2, 905, 245),
        R('Hollow Oak', 'grove', 1, 215, 330), R('Wintersett', 'meadow', 2, 480, 300), R('Glimmer Pond', 'marsh', 1, 740, 370), R('Rimefen', 'marsh', 2, 95, 540),
        R('Holly Thicket', 'grove', 2, 350, 500), R('Sledge Hill', 'meadow', 1, 640, 545), R('Starlight Glade', 'grove', 2, 870, 565), R('Drift Hollow', 'marsh', 2, 215, 670),
        R('Hearthstone', 'meadow', 2, 500, 670),
      ],
      edges: [[0, 1], [0, 4], [1, 2], [1, 5], [2, 3], [2, 5], [2, 6], [3, 6], [3, 10], [4, 5], [4, 7], [4, 8], [5, 6], [5, 8], [5, 9], [6, 9], [6, 10], [7, 8], [7, 11], [8, 9], [8, 11], [8, 12], [9, 10], [9, 12], [11, 12]],
      river: [[2, 5], [5, 8], [8, 11]], riverIn: { x: 900, y: -14, to: 2 }, riverOut: { from: 11, x: 180, y: 780 },
      starts: { badger: 0, rabbit: 12, owl: 10, otter: 2, fox: 6, hedgehog: 7, frog: 11, mole: 1 }, rabbit2: 3,
      dens: [4, 9],
    },
    // ---- big maps, for 5–8 players: a 1560×1160 frame around the same centre, two decks, 14 rounds ----
    bigautumn: {
      name: 'The Thornwood Wilds', rule: null, ruleText: 'For 5–8 players. The classic autumn wood, grown wide. No special rule.',
      frame: BIG_FRAME, players: [5, 8], decks: 2, rounds: 14, seatBonus: true,
      regions: [
        R('Wychwood', 'grove', 2, -140, -100), R('Chestnut Lea', 'meadow', 2, 155, -100), R('Ashdown', 'meadow', 2, 475, -100), R('Harrow Field', 'meadow', 1, 825, -100), R('Fernbrake', 'grove', 2, 1140, -95), R('Mudlark Pool', 'marsh', 2, -180, 185),
        R('Quince Mead', 'meadow', 2, 85, 290), R('Copperbeech', 'grove', 1, 320, 120), R('Sloe Bank', 'marsh', 1, 620, 125), R('Bramblegate', 'grove', 2, 900, 185), R('Crabapple Green', 'meadow', 1, 1180, 230), R('Russet Marsh', 'marsh', 2, -165, 485),
        R('Tawny Fen', 'marsh', 2, 360, 380), R('Conker Hill', 'meadow', 2, 645, 400), R('Hazel Ford', 'marsh', 2, 915, 480), R('Leafmould Dell', 'grove', 2, 125, 575), R('Hollybrook', 'marsh', 2, 410, 640), R('Rusthollow', 'grove', 2, 705, 675),
        R('Rookery', 'grove', 2, 1180, 530), R('Bonfire Hill', 'meadow', 2, -90, 780), R('Gorse Common', 'meadow', 2, 210, 865), R('Emberleaf', 'grove', 2, 520, 880), R('Reedmere', 'marsh', 1, 900, 880), R('Mossy Bottom', 'marsh', 2, 1180, 825),
      ],
      edges: [[0, 1], [0, 5], [1, 2], [1, 6], [1, 7], [2, 3], [2, 7], [2, 8], [3, 4], [3, 8], [3, 9], [4, 9], [4, 10], [5, 6], [5, 11], [6, 7], [6, 11], [6, 12], [6, 15], [7, 8], [7, 12], [8, 9], [8, 12], [8, 13], [9, 10], [9, 13], [9, 14], [10, 14], [10, 18], [11, 15], [11, 19], [12, 13], [12, 15], [12, 16], [13, 14], [13, 16], [13, 17], [14, 17], [14, 18], [14, 22], [15, 16], [15, 19], [15, 20], [16, 17], [16, 20], [16, 21], [17, 21], [17, 22], [18, 23], [19, 20], [20, 21], [21, 22], [22, 23]],
      river: [[5, 6], [6, 12], [12, 13], [13, 14], [14, 18]], riverIn: { x: -338, y: 122, to: 5 }, riverOut: { from: 18, x: 1347, y: 562 },
      starts: { badger: 2, rabbit: 23, owl: 6, otter: 0, fox: 14, hedgehog: 19, frog: 21, mole: 4 }, rabbit2: 5,
    },
    bigspring: {
      name: 'The Blossom Reaches', rule: 'blossom', ruleText: 'For 5–8 players. Blossoms: in meadow season, gain 2 victory points at the end of your turn for each blossoming clearing you rule.',
      frame: BIG_FRAME, players: [5, 8], decks: 2, rounds: 14, seatBonus: true, blossoms: [10,  6,  14,  22],
      regions: [
        R('Sapling Dell', 'grove', 2, -180, -100), R('Violet Glade', 'grove', 2, 95, -100), R('Lambkin Down', 'meadow', 2, 380, -100), R('Clover Mead', 'meadow', 2, 665, -65), R('Catkin Copse', 'grove', 2, 930, 10), R('Primula Field', 'meadow', 2, 1180, -100),
        R('Skylark Rise', 'meadow', 2, -70, 160), R('Kingcup Ford', 'marsh', 1, 220, 145), R('Puddle End', 'marsh', 2, 490, 165), R('Frogspawn Pool', 'marsh', 2, 865, 285), R('Bluebell Bank', 'meadow', 2, 1155, 210), R('Rainbrook', 'marsh', 2, -180, 420),
        R('Budding Wood', 'grove', 2, 110, 400), R('Buttercup Hill', 'meadow', 1, 605, 400), R('Cowslip Green', 'meadow', 2, -15, 650), R('Marigold Fen', 'marsh', 1, 300, 620), R('Hawthorn Hollow', 'grove', 1, 595, 665), R('Willowmere', 'marsh', 2, 885, 580),
        R('Nesting Wood', 'grove', 2, 1175, 510), R('Cherrybloom', 'grove', 2, -180, 880), R('Wren Thicket', 'grove', 1, 140, 880), R('Dewpond', 'marsh', 2, 430, 880), R('Daisy Lea', 'meadow', 2, 775, 880), R('Tadpole Mere', 'marsh', 2, 1065, 825),
      ],
      edges: [[0, 1], [0, 6], [1, 2], [1, 6], [1, 7], [2, 3], [2, 7], [2, 8], [3, 4], [3, 8], [4, 5], [4, 9], [4, 10], [5, 10], [6, 7], [6, 11], [6, 12], [7, 8], [7, 12], [8, 13], [9, 10], [9, 13], [9, 17], [9, 18], [10, 18], [11, 12], [11, 14], [12, 14], [12, 15], [13, 15], [13, 16], [13, 17], [14, 15], [14, 19], [14, 20], [15, 16], [15, 20], [15, 21], [16, 17], [16, 21], [16, 22], [17, 18], [17, 22], [17, 23], [18, 23], [19, 20], [20, 21], [21, 22], [22, 23]],
      river: [[11, 12], [12, 15], [15, 13], [13, 9], [9, 18]], riverIn: { x: -350, y: 432, to: 11 }, riverOut: { from: 18, x: 1313, y: 610 },
      starts: { badger: 23, rabbit: 5, owl: 21, otter: 11, fox: 8, hedgehog: 19, frog: 0, mole: 9 }, rabbit2: 18,
    },
    bigsummer: {
      name: 'The Sunfire Plains', rule: 'fair', ruleText: 'For 5–8 players. Summer Fair: whoever rules the Fairground draws 1 extra card at the end of their turn.',
      frame: BIG_FRAME, players: [5, 8], decks: 2, rounds: 14, seatBonus: true, fair: 16,
      regions: [
        R('Minnow Brook', 'marsh', 2, -180, 35), R('Midge Marsh', 'marsh', 2, 75, -100), R('Dragonfly Pool', 'marsh', 1, 345, 5), R('Heron Shallows', 'marsh', 2, 615, -100), R('Lime Grove', 'grove', 2, 895, -90), R('Dappled Dell', 'grove', 2, 1180, -100),
        R('Golden Mead', 'meadow', 1, 120, 190), R('Shadewood', 'grove', 2, 585, 185), R('Thistle Green', 'meadow', 2, 875, 205), R('Poppy Rise', 'meadow', 2, 1180, 155), R('Lotus Mere', 'marsh', 2, -180, 325), R('Elmshade', 'grove', 2, 75, 480),
        R('Warmwater', 'marsh', 2, 365, 360), R('Cicada Wood', 'grove', 2, 1090, 390), R('Shallow Ford', 'marsh', 1, -180, 615), R('Honeysuckle Copse', 'grove', 2, 310, 635), R('Sunbake Down', 'meadow', 2, 580, 585), R('Sandbar Fen', 'marsh', 1, 845, 505),
        R('Harebell Hill', 'meadow', 2, 1180, 630), R('Mulberry Thicket', 'grove', 2, -85, 880), R('Cornflower Lea', 'meadow', 1, 205, 880), R('Bee Bank', 'meadow', 2, 565, 880), R('Larch Hollow', 'grove', 2, 855, 805), R('Haymaker Field', 'meadow', 2, 1140, 880),
      ],
      edges: [[0, 1], [0, 6], [0, 10], [1, 2], [1, 6], [2, 3], [2, 6], [2, 7], [2, 12], [3, 4], [3, 7], [3, 8], [4, 5], [4, 8], [4, 9], [5, 9], [6, 10], [6, 11], [6, 12], [7, 8], [7, 12], [7, 16], [7, 17], [8, 9], [8, 13], [8, 17], [9, 13], [10, 11], [10, 14], [11, 12], [11, 14], [11, 15], [12, 15], [12, 16], [13, 17], [13, 18], [14, 19], [15, 16], [15, 20], [15, 21], [16, 17], [16, 21], [16, 22], [17, 18], [17, 22], [18, 22], [18, 23], [19, 20], [20, 21], [21, 22], [22, 23]],
      river: [[10, 6], [6, 2], [2, 7], [7, 17], [17, 18]], riverIn: { x: -335, y: 395, to: 10 }, riverOut: { from: 18, x: 1339, y: 689 },
      starts: { badger: 3, rabbit: 1, owl: 13, otter: 10, fox: 21, hedgehog: 5, frog: 23, mole: 19 }, rabbit2: 12,
    },
    bigwinter: {
      name: 'The Frostfell Wilds', rule: 'dens', ruleText: 'For 5–8 players. Snug dens: no battles can happen in the four den clearings.',
      frame: BIG_FRAME, players: [5, 8], decks: 2, rounds: 14, seatBonus: true, dens: [6,  15,  14,  1],
      regions: [
        R('Coldspring', 'marsh', 2, -180, -100), R('Snowfield', 'meadow', 2, 110, -100), R('Wintermere', 'marsh', 2, 380, 5), R('Yule Copse', 'grove', 2, 645, -100), R('Iceford', 'marsh', 2, 930, -55), R('Icicle Rise', 'meadow', 2, 1180, 85),
        R('Frostmarsh', 'marsh', 2, -180, 170), R('Frozen Mere', 'marsh', 2, 160, 190), R('Slush Fen', 'marsh', 2, 440, 295), R('Drift Common', 'meadow', 1, 690, 170), R('Glassbrook', 'marsh', 2, 955, 270), R('Sledge Hill', 'meadow', 2, -30, 390),
        R('Ivywood', 'grove', 2, 225, 485), R('Fir Thicket', 'grove', 1, 705, 460), R('Owlsnow Wood', 'grove', 2, 1180, 440), R('Spruce Hollow', 'grove', 2, -180, 605), R('Hoarfrost Down', 'meadow', 2, 470, 625), R('Skating Pool', 'marsh', 1, 955, 605),
        R('Juniper Glade', 'grove', 2, -180, 880), R('Holly Dell', 'grove', 1, 75, 735), R('Whiteacre', 'meadow', 2, 315, 880), R('Pinehold', 'grove', 1, 605, 880), R('Ptarmigan Lea', 'meadow', 2, 890, 880), R('Rime Green', 'meadow', 2, 1180, 840),
      ],
      edges: [[0, 1], [0, 6], [1, 2], [1, 6], [1, 7], [2, 3], [2, 7], [2, 8], [2, 9], [3, 4], [3, 9], [4, 5], [4, 9], [4, 10], [5, 10], [5, 14], [6, 7], [6, 11], [7, 8], [7, 11], [7, 12], [8, 9], [8, 12], [8, 13], [8, 16], [9, 10], [9, 13], [10, 13], [10, 14], [10, 17], [11, 12], [11, 15], [11, 19], [12, 16], [12, 19], [12, 20], [13, 16], [13, 17], [14, 17], [14, 23], [15, 18], [15, 19], [16, 20], [16, 21], [17, 22], [17, 23], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23]],
      river: [[6, 1], [1, 2], [2, 9], [9, 10], [10, 14]], riverIn: { x: -304, y: 286, to: 6 }, riverOut: { from: 14, x: 1316, y: 542 },
      starts: { badger: 11, rabbit: 8, owl: 0, otter: 5, fox: 3, hedgehog: 20, frog: 22, mole: 18 }, rabbit2: 23,
    },
    // The Great Wood: all four seasons, one per corner (corners: top-left, top-right, bottom-right, bottom-left),
    // each keeping its season's rule, with the Elder Oak in the middle.
    great: {
      name: 'The Great Wood', rule: 'oak', ruleText: 'For 5–8 players. Four seasons, one per corner: blossoms in spring, the Fairground in summer, snug dens in winter. Whoever rules the Elder Oak in the middle gains 1 victory point at the end of their turn.',
      frame: BIG_FRAME, players: [5, 8], decks: 2, rounds: 14, seatBonus: true, corners: ['spring', 'summer', 'autumn', 'winter'],
      oak: 13, blossoms: [1, 7], fair: 4, dens: [16, 17],
      regions: [
        R('Rootmoor', 'grove', 2, -170, -80), R('Foxglove Rise', 'meadow', 1, 90, -100), R('Kingfisher Pool', 'marsh', 2, 350, -70), R('Owlbury Wood', 'grove', 2, 640, -90), R('Sorrel Down', 'meadow', 2, 900, -70), R('Heronmere', 'marsh', 2, 1170, -90),
        R('Newtwater', 'marsh', 2, -60, 170), R('Ivy Tangle', 'grove', 2, 220, 160), R('Mistle Marsh', 'marsh', 2, 500, 130), R('Acorn Green', 'meadow', 2, 780, 160), R('Blackthorn', 'grove', 1, 1060, 170),
        R('Barley Lea', 'meadow', 1, -180, 420), R('Lilyford', 'marsh', 2, 120, 400), R('Elder Oak', 'grove', 3, 500, 400), R('Coldbrook', 'marsh', 2, 880, 400), R('Harvest Hill', 'meadow', 2, 1180, 420),
        R('Hollin Wood', 'grove', 2, -60, 650), R('Millstone Green', 'meadow', 2, 240, 660), R('Weir Pool', 'marsh', 2, 520, 670), R('Yew Hollow', 'grove', 2, 790, 650), R('Cowbell Down', 'meadow', 2, 1060, 660),
        R('Primrose Lea', 'meadow', 1, 100, 870), R('Sedge Fen', 'marsh', 2, 440, 880), R('Rowan Dell', 'grove', 2, 840, 875),
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [1, 6], [1, 7], [2, 7], [2, 8], [3, 8], [3, 9], [4, 9], [4, 10], [5, 10],
        [6, 7], [7, 8], [8, 9], [9, 10], [6, 11], [6, 12], [7, 12], [7, 13], [8, 13], [9, 13], [9, 14], [10, 14], [10, 15],
        [11, 12], [12, 13], [13, 14], [14, 15], [11, 16], [12, 16], [12, 17], [13, 18], [14, 19], [14, 20], [15, 20],
        [16, 17], [17, 18], [18, 19], [19, 20], [16, 21], [17, 21], [17, 22], [18, 22], [19, 23], [20, 23], [21, 22], [22, 23]],
      river: [[2, 7], [7, 12], [12, 17], [17, 18], [18, 19], [19, 23]], riverIn: { x: 330, y: -206, to: 2 }, riverOut: { from: 23, x: 960, y: 982 },
      starts: { badger: 15, rabbit: 21, owl: 3, otter: 18, fox: 0, hedgehog: 5, frog: 12, mole: 20 }, rabbit2: 9,
    },
  };
  const MAP_KEYS = Object.keys(MAPS);
  const COMPILED = {};
  for (const k of MAP_KEYS) {
    const m = MAPS[k], n = m.regions.length;
    const adj = m.regions.map((_, i) => m.edges.filter(e => e.includes(i)).map(e => (e[0] === i ? e[1] : e[0])));
    COMPILED[k] = { key: k, ...m, adj, riverside: m.regions.map((_, i) => m.river.some(e => e.includes(i))), n };
  }
  // The engine's rules read these through the current map. Every exported function that takes a game state
  // switches to that game's map first (see api below), so they always match the state being worked on.
  // ponytail: module-level "current map" instead of threading the map through ~40 call sites; fine while calls are synchronous.
  let M = COMPILED.autumn, REGIONS = M.regions, EDGES = M.edges, RIVER = M.river, ADJ = M.adj, RIVERSIDE = M.riverside;
  function use(s) {
    const m = COMPILED[(s && s.map) || 'autumn'] || COMPILED.autumn;
    if (m !== M) { M = m; REGIONS = m.regions; EDGES = m.edges; RIVER = m.river; ADJ = m.adj; RIVERSIDE = m.riverside; }
    return m;
  }
  const isRiver = (a, b) => RIVER.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

  const FACTIONS = {
    badger: { name: 'Badger Clans',   short: 'Badgers', color: '#4b4f58', critters: 20, building: 'sett', maxB: 6, start: 0 },
    rabbit: { name: 'Rabbit Warrens', short: 'Rabbits', color: '#d9822b', critters: 28, building: null,   maxB: 0, start: 3 },
    owl:    { name: 'Owl Parliament', short: 'Owls',    color: '#7b5ea7', critters: 10, building: 'nest', maxB: 4, start: 8 },
    otter:  { name: 'Otter Company',  short: 'Otters',  color: '#2f7fb5', critters: 14, building: 'post', maxB: 5, start: 12 },
    fox:      { name: 'Fox Raiders',      short: 'Foxes',     color: '#c0392b', critters: 16, building: null,     maxB: 0, start: 2 },
    hedgehog: { name: 'Hedgehog Hollows', short: 'Hedgehogs', color: '#8d6e3f', critters: 18, building: 'hollow', maxB: 5, start: 4 },
    frog:     { name: 'Frog Chorus',      short: 'Frogs',     color: '#3f9a4a', critters: 18, building: 'lily pad', maxB: 4, start: 10 },
    mole:     { name: 'Mole Delvers',     short: 'Moles',     color: '#c2507f', critters: 16, building: 'tunnel', maxB: 5, start: 9 },
  };
  const FACTION_KEYS = Object.keys(FACTIONS);

  const WIN = 30, MAX_ROUNDS = 20, HAND_LIMIT = 5;
  const SETT_COST = [0, 1, 2, 2, 3, 3];   // stone to place a sett, indexed by setts already on the map
  const SETT_VP = [0, 1, 1, 2, 2, 3];     // victory points for placing it
  const OWL_NEST_VP = [0, 0, 1, 2, 3];
  const OTTER_COST = { move: 1, fight: 2, hire: 2, post: 3 };
  const handLimit = f => f === 'hedgehog' ? 7 : HAND_LIMIT;   // hedgehogs hoard

  const CARD_TYPES = {
    ambush:    { name: 'Ambush',    text: 'Triggers by itself when you are attacked in a matching region: deal 2 hits first. The attacker can cancel it with a matching Ambush.' },
    rally:     { name: 'Rally',     text: 'Place 2 critters (owls: 1) in a matching region where you have a piece.' },
    forage:    { name: 'Forage',    text: 'Gain 2 victory points if you rule 2 or more regions of this terrain.' },
    hasten:    { name: 'Hasten',    text: '+1 action this turn (otters: +2 coins).' },
    provision: { name: 'Provision', text: 'Draw 2 cards.' },
    moon:      { name: 'Moonlight', text: 'Wild: pays any terrain cost. Play it to draw 1 card and get +1 action (otters: +1 coin).' },
    pickpocket:{ name: 'Pickpocket', text: 'In a matching region you share with a rival, take a random card from their hand.' },
    stampede:  { name: 'Stampede',  text: 'In a matching region where you have 3 or more critters, remove every other critter there. You lose 2.' },
    sabotage:  { name: 'Sabotage',  text: 'In a matching region where you have a critter, destroy one rival building (+1 victory point).' },
    path:      { name: 'Secret Path', text: 'This turn, your next move from a matching region may go to any region and costs nothing.' },
    arms:      { name: 'Call to Arms', text: 'Place 1 critter in every matching region you rule.' },
    fortify:   { name: 'Fortify',   text: 'Until your next turn, you take 1 fewer hit in every battle in matching regions.' },
  };

  // ---------- helpers ----------
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function buildDeck(copies = 1) {
    let id = 1; const cards = [];
    for (let k = 0; k < copies; k++) for (const t of TERRAINS) {
      for (const [type, n] of [['ambush', 2], ['rally', 3], ['forage', 3], ['hasten', 2], ['provision', 2], ['pickpocket', 2], ['stampede', 1], ['sabotage', 1], ['path', 1], ['arms', 1], ['fortify', 1]]) {
        for (let i = 0; i < n; i++) cards.push({ id: id++, terrain: t, type });
      }
    }
    for (let i = 0; i < 6 * copies; i++) cards.push({ id: id++, terrain: 'moon', type: 'moon' });
    return shuffle(cards);
  }
  const P = (s, f) => s.players.find(p => p.faction === f);
  const fname = f => FACTIONS[f].short;
  const critters = (s, r, f) => s.regions[r].c[f] || 0;
  const buildingsOf = (s, r, f) => s.regions[r].b.filter(b => b === f).length;
  const pieces = (s, r, f) => critters(s, r, f) + buildingsOf(s, r, f);
  const onMap = (s, f) => s.regions.reduce((n, R) => n + (R.c[f] || 0), 0);
  const buildingsOnMap = (s, f) => s.regions.reduce((n, R) => n + R.b.filter(b => b === f).length, 0);
  const supply = (s, f) => FACTIONS[f].critters - onMap(s, f);
  const freeSlots = (s, r) => REGIONS[r].slots - s.regions[r].b.length;
  const season = s => TERRAINS[(s.round - 1) % 3];
  const matches = (card, t) => card.terrain === t || card.terrain === 'moon';
  const cardName = c => `${c.terrain === 'moon' ? '' : cap(c.terrain) + ' '}${CARD_TYPES[c.type].name}`;
  function cap(x) { return x[0].toUpperCase() + x.slice(1); }

  function ruler(s, r) {
    let best = null, bv = 0, tie = false;
    for (const p of s.players) {
      const v = p.faction === 'mole' ? critters(s, r, 'mole') : pieces(s, r, p.faction);
      if (v > bv) { best = p.faction; bv = v; tie = false; } else if (v === bv && v > 0) tie = true;
    }
    return tie ? null : best;
  }
  const rules = (s, f, r) => ruler(s, r) === f;
  const ruledCount = (s, f, t) => REGIONS.reduce((n, R, i) => n + ((!t || R.terrain === t) && rules(s, f, i) ? 1 : 0), 0);

  function log(s, msg) { s.logN = (s.logN || 0) + 1; s.log.push(msg); if (s.log.length > 200) s.log.shift(); }
  function place(s, r, f, n) {
    n = Math.max(0, Math.min(n, supply(s, f)));
    if (n) s.regions[r].c[f] = critters(s, r, f) + n;
    return n;
  }
  function draw(s, p, n) {
    let got = 0;
    for (let i = 0; i < n; i++) {
      if (!s.deck.length) { s.deck = shuffle(s.discard); s.discard = []; }
      if (!s.deck.length) break;
      p.hand.push(s.deck.pop()); got++;
    }
    return got;
  }
  function takeCard(s, p, id) {
    const i = p.hand.findIndex(c => c.id === id);
    if (i < 0) return null;
    const [c] = p.hand.splice(i, 1);
    s.discard.push(c);
    return c;
  }
  function gain(s, f, n, why) {
    if (n <= 0 || s.winner) return;
    const p = P(s, f);
    p.renown += n;
    if (why) log(s, `${fname(f)} gain ${n} victory point${n === 1 ? "" : "s"} (${why}).`);
    if (p.renown >= WIN) { s.winner = f; s.phase = 'over'; log(s, `🏆 ${p.name} (${fname(f)}) reach ${WIN} victory points and win!`); }
  }
  const CARD_KEEP = { moon: 5, ambush: 4, forage: 3, rally: 2, provision: 2, hasten: 1 };
  function costCard(p, t) {
    const opts = p.hand.filter(c => matches(c, t));
    opts.sort((a, b) => CARD_KEEP[a.type] - CARD_KEEP[b.type]);
    return opts[0] || null;
  }
  const wet = r => REGIONS[r].terrain === 'marsh' || RIVERSIDE[r];
  const wetS = (s, r) => wet(r) || s.flooded === r;   // frogs' Flood makes one clearing wet until their next turn
  // frogs: biggest group of connected clearings they rule
  function chorus(s, f) {
    const seen = new Set(); let best = 0;
    for (let i = 0; i < REGIONS.length; i++) {
      if (seen.has(i) || !rules(s, f, i)) continue;
      let n = 0; const st = [i]; seen.add(i);
      while (st.length) { const r = st.pop(); n++; for (const a of ADJ[r]) if (!seen.has(a) && rules(s, f, a)) { seen.add(a); st.push(a); } }
      best = Math.max(best, n);
    }
    return best;
  }
  function within2(r) {
    const set = new Set(ADJ[r]);
    for (const a of ADJ[r]) for (const b of ADJ[a]) set.add(b);
    set.delete(r);
    return [...set];
  }

  // ---------- setup & turn flow ----------
  function newGame(seats, mapKey) {
    const map = MAPS[mapKey] ? mapKey : 'autumn';
    use({ map });
    const s = {
      map,
      // seatBonus: with 5-8 players the early seats win far more often, so each later seat starts 1 victory point further ahead.
      players: seats.map((x, i) => ({ faction: x.faction, name: x.name, ai: !!x.ai, renown: M.seatBonus ? i : 0, hand: [], stone: 0, coins: 0 })),
      regions: REGIONS.map(() => ({ c: {}, b: [] })),
      deck: buildDeck(M.decks || 1), discard: [], current: 0, round: 1, maxRounds: M.rounds || MAX_ROUNDS, phase: 'main',
      actionsLeft: 0, flags: {}, log: [], winner: null, lastBattle: null, seq: 0,
    };
    for (const p of s.players) {
      const f = p.faction, st = M.starts[f];
      if (f === 'badger') { s.regions[st].b.push('badger'); place(s, st, f, 2); for (const a of ADJ[st]) place(s, a, f, 1); }
      if (f === 'rabbit') { place(s, st, f, 4); place(s, M.rabbit2, f, 2); }
      if (f === 'owl') { s.regions[st].b.push('owl'); place(s, st, f, 3); }
      if (f === 'otter') { s.regions[st].b.push('otter'); place(s, st, f, 3); p.coins = 2; }
      if (f === 'fox') place(s, st, f, 4);
      if (f === 'hedgehog' || f === 'frog' || f === 'mole') { s.regions[st].b.push(f); place(s, st, f, 3); }
      draw(s, p, 4);
    }
    log(s, `The war for ${M.name} begins. First to 30 victory points wins.`);
    startTurn(s);
    return s;
  }

  function startTurn(s) {
    const p = s.players[s.current], f = p.faction;
    s.flags = {}; s.phase = 'main'; s.actionsLeft = 0;
    if (s.fortify) delete s.fortify[f];
    log(s, `— Round ${s.round} (${season(s)} season): ${p.name}'s turn (${fname(f)}) —`);
    if (f === 'badger') {
      const n = buildingsOnMap(s, f); p.stone = Math.min(10, p.stone + n); s.actionsLeft = 3;
      log(s, `Badgers gather ${n} stone (now ${p.stone}).`);
    } else if (f === 'rabbit') {
      const ruled = REGIONS.map((_, i) => i).filter(i => rules(s, f, i)).sort((a, b) => critters(s, a, f) - critters(s, b, f)).slice(0, 4);
      let n = 0; for (const r of ruled) n += place(s, r, f, 1);
      log(s, `Rabbits breed: +${n} rabbit${n === 1 ? '' : 's'}.`);
      s.actionsLeft = 3;
    } else if (f === 'owl') {
      s.actionsLeft = 2 + buildingsOnMap(s, f);
      const rivals = s.players.filter(q => q.faction !== f).sort((a, b) => b.renown - a.renown);
      s.prey = rivals.length ? rivals[0].faction : null;
      if (s.prey) log(s, `Owls mark the ${fname(s.prey)} as prey.`);
      log(s, `Owls take wing with ${s.actionsLeft} actions.`);
    } else if (f === 'otter') {
      const inc = 1 + buildingsOnMap(s, f); p.coins = Math.min(12, p.coins + inc);
      log(s, `Otters collect ${inc} coins.`);
    } else if (f === 'fox') {
      let r = M.starts.fox, most = 0;
      for (let i = 0; i < REGIONS.length; i++) if (critters(s, i, f) > most) { most = critters(s, i, f); r = i; }
      const n = place(s, r, f, 2); s.actionsLeft = 3;
      log(s, `Foxes prowl: +${n} in ${REGIONS[r].name}.`);
    } else if (f === 'hedgehog') {
      const n = draw(s, p, Math.min(2, buildingsOnMap(s, f))); s.actionsLeft = 3;
      log(s, `Hedgehogs forage ${n} card${n === 1 ? '' : 's'}.`);
    } else if (f === 'frog') {
      s.flooded = null;
      let n = 0; for (let i = 0; i < REGIONS.length; i++) if (buildingsOf(s, i, f) || (REGIONS[i].terrain === 'marsh' && rules(s, f, i))) n += place(s, i, f, 1);
      // Big chorus: with 5+ players frogs get crowded out of the marshes, so they spawn 1 extra frog at a lily pad.
      const pad = s.players.length > 4 ? REGIONS.findIndex((_, i) => buildingsOf(s, i, f)) : -1;
      if (pad >= 0) n += place(s, pad, f, 1);
      s.actionsLeft = 3;
      log(s, `Frogs spawn: +${n} frog${n === 1 ? '' : 's'}.`);
    } else if (f === 'mole') {
      let n = 0; s.regions.forEach((R, i) => { for (const b of R.b) if (b === f) n += place(s, i, f, 1); });
      s.actionsLeft = 3;
      log(s, `Moles surface: +${n} mole${n === 1 ? '' : 's'}.`);
    }
  }

  function endTurn(s) {
    const p = s.players[s.current], f = p.faction;
    let d = 1;
    if (f === 'badger') {
      const n = s.regions.reduce((k, R, i) => k + (REGIONS[i].terrain === season(s) ? R.b.filter(b => b === f).length : 0), 0);
      gain(s, f, n, `setts in ${season(s)}`);
      if (buildingsOnMap(s, f) >= 4) d++;
    } else if (f === 'rabbit') {
      const n = ruledCount(s, f, season(s)) + Math.floor(ruledCount(s, f) / 3);
      gain(s, f, n, `ruling the ${season(s)}`);
      // Overrun: rivals outnumbered 2 to 1 by rabbits lose a critter there
      let lost = 0;
      s.regions.forEach((R, i) => { const mine = critters(s, i, f); for (const q of s.players) { const t = q.faction; if (t !== f && R.c[t] > 0 && mine >= 2 * R.c[t]) { R.c[t]--; lost++; } } });
      if (lost) log(s, `Rabbits overrun: rivals lose ${lost} critter${lost === 1 ? '' : 's'}.`);
    } else if (f === 'owl') {
      gain(s, f, OWL_NEST_VP[buildingsOnMap(s, f)], 'nests');
    } else if (f === 'otter') {
      let n = 0;
      s.regions.forEach((R, i) => { const k = R.b.filter(b => b === f).length; if (k) { const rl = ruler(s, i); n += k * (rl && rl !== f ? 2 : 1); } });
      const posts = buildingsOnMap(s, f);
      gain(s, f, n, 'trade');
      if (posts >= 3) d++;
    } else if (f === 'fox') {
      const n = s.regions.filter((R, i) => critters(s, i, f) && R.b.some(b => b !== f)).length;
      gain(s, f, Math.min(2, n), 'lurking by enemy buildings');
    } else if (f === 'hedgehog') {
      // hedgehogs score by turning in card sets (the 'collect' action)
    } else if (f === 'frog') {
      gain(s, f, chorus(s, f), 'chorus');
    } else if (f === 'mole') {
      const n = s.regions.reduce((k, R, i) => k + (REGIONS[i].terrain === season(s) ? R.b.filter(b => b === f).length : 0), 0);
      gain(s, f, n + Math.floor(buildingsOnMap(s, f) / 2), 'tunnels');
    }
    // map rules
    if (M.oak !== undefined && rules(s, f, M.oak)) gain(s, f, 1, 'the Elder Oak');
    if (M.blossoms && season(s) === 'meadow') gain(s, f, 2 * M.blossoms.filter(r => rules(s, f, r)).length, 'blossoms');
    if (M.fair !== undefined && rules(s, f, M.fair)) { d++; log(s, `${fname(f)} hold the Summer Fair: +1 card.`); }
    if (s.phase === 'over') return;
    const got = draw(s, p, d);
    log(s, `${fname(f)} draw ${got} card${got === 1 ? '' : 's'}.`);
    if (p.hand.length > handLimit(f)) { s.phase = 'discard'; return; }
    nextTurn(s);
  }

  function nextTurn(s) {
    if (s.winner) return;
    s.current = (s.current + 1) % s.players.length;
    if (s.current === 0) s.round++;
    if (s.round > (s.maxRounds || MAX_ROUNDS)) {
      const best = s.players.slice().sort((a, b) => b.renown - a.renown)[0];
      s.winner = best.faction; s.phase = 'over';
      log(s, `The seasons run out. ${best.name} (${fname(best.faction)}) win with the most victory points.`);
      return;
    }
    startTurn(s);
  }

  // Hedgehog sets: 3 cards of one terrain, or one of each ('mixed'). Moonlight fills any gap. Returns the cards or null.
  function setCards(p, t) {
    const pool = p.hand.slice().sort((a, b) => (a.terrain === 'moon') - (b.terrain === 'moon')), used = [];
    for (const need of t === 'mixed' ? TERRAINS : [t, t, t]) {
      const c = pool.find(c => !used.includes(c) && c.terrain === need) || pool.find(c => !used.includes(c) && c.terrain === 'moon');
      if (!c) return null; used.push(c);
    }
    return used;
  }
  // What a fox raid takes: 1 stone from badgers, up to 2 coins from otters, otherwise a card.
  const raidLoot = q => q.faction === 'badger' && q.stone > 0 ? '1 stone' : q.faction === 'otter' && q.coins > 0 ? `${Math.min(2, q.coins)} coin${Math.min(2, q.coins) > 1 ? 's' : ''}` : q.hand.length ? 'a card' : '';

  // ---------- actions ----------
  function canPay(s, p, kind) {
    return p.faction === 'otter' ? p.coins >= OTTER_COST[kind] : s.actionsLeft > 0;
  }
  function pay(s, p, kind) {
    if (p.faction === 'otter') p.coins -= OTTER_COST[kind]; else s.actionsLeft--;
  }

  function listActions(s, f) {
    if (s.phase === 'over' || s.players[s.current].faction !== f) return [];
    const p = P(s, f), out = [], N = REGIONS.length, RN = i => REGIONS[i].name;
    if (s.phase === 'discard') {
      for (const c of p.hand) out.push({ type: 'discard', card: c.id, label: `Discard ${cardName(c)}` });
      return out;
    }
    out.push({ type: 'end', label: 'End turn' });

    for (const c of p.hand) {
      const nm = cardName(c);
      if (c.type === 'forage' && ruledCount(s, f, c.terrain) >= 2) out.push({ type: 'card', card: c.id, label: `Play ${nm}: +2 victory points` });
      if (c.type === 'rally' && supply(s, f) > 0) {
        for (let r = 0; r < N; r++) if (REGIONS[r].terrain === c.terrain && pieces(s, r, f) > 0)
          out.push({ type: 'card', card: c.id, region: r, label: `Play ${nm} in ${RN(r)}` });
      }
      if (c.type === 'hasten') out.push({ type: 'card', card: c.id, label: `Play ${nm}: ${f === 'otter' ? '+2 coins' : '+1 action'}` });
      if (c.type === 'provision') out.push({ type: 'card', card: c.id, label: `Play ${nm}: draw 2` });
      const inT = r => REGIONS[r].terrain === c.terrain;
      if (c.type === 'pickpocket') for (let r = 0; r < N; r++) if (inT(r) && pieces(s, r, f)) for (const q of s.players)
        if (q.faction !== f && q.hand.length && pieces(s, r, q.faction)) out.push({ type: 'card', card: c.id, region: r, target: q.faction, label: `Play ${nm}: rob the ${fname(q.faction)} in ${RN(r)}` });
      if (c.type === 'stampede') for (let r = 0; r < N; r++) if (inT(r) && critters(s, r, f) >= 3 && s.players.some(q => q.faction !== f && critters(s, r, q.faction)))
        out.push({ type: 'card', card: c.id, region: r, label: `Play ${nm} in ${RN(r)}` });
      if (c.type === 'sabotage') for (let r = 0; r < N; r++) if (inT(r) && critters(s, r, f)) for (const q of s.players)
        if (q.faction !== f && buildingsOf(s, r, q.faction)) out.push({ type: 'card', card: c.id, region: r, target: q.faction, label: `Play ${nm}: wreck a ${FACTIONS[q.faction].building} in ${RN(r)}` });
      if (c.type === 'path' && !s.flags.path) out.push({ type: 'card', card: c.id, label: `Play ${nm}: next ${c.terrain} move goes anywhere` });
      if (c.type === 'arms' && supply(s, f) > 0 && ruledCount(s, f, c.terrain)) out.push({ type: 'card', card: c.id, label: `Play ${nm}: +1 in each ${c.terrain} you rule` });
      if (c.type === 'fortify' && !(s.fortify && s.fortify[f])) out.push({ type: 'card', card: c.id, label: `Play ${nm}: block 1 hit in ${c.terrain}` });
      if (c.type === 'moon') out.push({ type: 'card', card: c.id, label: `Play ${nm}: draw 1, ${f === 'otter' ? '+1 coin' : '+1 action'}` });
      if (f === 'badger' && p.stone < 10) out.push({ type: 'quarry', card: c.id, label: `Quarry: discard ${nm} for 1 stone` });
      if (f === 'otter' && p.coins < 12) out.push({ type: 'trade', card: c.id, label: `Trade: sell ${nm} for 1 coin` });
    }

    const pathT = s.flags.path;
    if (pathT) for (let r = 0; r < N; r++) {
      const n = critters(s, r, f); if (!n || REGIONS[r].terrain !== pathT) continue;
      for (let d = 0; d < N; d++) if (d !== r) out.push({ type: 'move', from: r, to: d, max: n, secret: true, label: `Secret path ${RN(r)} → ${RN(d)}` });
    }
    if (canPay(s, p, 'move')) {
      for (let r = 0; r < N; r++) {
        const n = critters(s, r, f); if (!n || (pathT && REGIONS[r].terrain === pathT)) continue;
        const free = new Set();   // destinations reached without needing rule
        if (f === 'frog') within2(r).filter(d => wetS(s, d)).forEach(d => free.add(d));
        if (f === 'mole' && buildingsOf(s, r, f)) for (let d = 0; d < N; d++) if (d !== r && buildingsOf(s, d, f)) free.add(d);
        const dests = f === 'owl' ? within2(r) : [...new Set([...ADJ[r], ...free])];
        const verb = { owl: 'Fly', frog: 'Leap', mole: 'Tunnel' }[f] || 'Move';
        for (const d of dests) {
          if (f === 'owl' || f === 'fox' || free.has(d) || (f === 'otter' && isRiver(r, d)) || rules(s, f, r) || rules(s, f, d))
            out.push({ type: 'move', from: r, to: d, max: n, label: `${verb} ${RN(r)} → ${RN(d)}` });
        }
      }
    }
    if (canPay(s, p, 'fight')) {
      for (let r = 0; r < N; r++) {
        if (!critters(s, r, f) || (M.dens && M.dens.includes(r))) continue;
        for (const q of s.players) if (q.faction !== f && pieces(s, r, q.faction) > 0)
          out.push({ type: 'fight', region: r, target: q.faction, label: `Attack ${fname(q.faction)} in ${RN(r)}` });
      }
    }

    const nb = buildingsOnMap(s, f);
    if (f === 'badger' && s.actionsLeft > 0) {
      if (!s.flags.mustered && nb > 0 && supply(s, f) > 0) out.push({ type: 'muster', label: 'Muster: +1 badger at each sett' });
      if (nb < 6 && p.stone >= SETT_COST[nb]) {
        for (let r = 0; r < N; r++) if (freeSlots(s, r) > 0 && rules(s, f, r))
          out.push({ type: 'build', region: r, label: `Dig a sett in ${RN(r)} (${SETT_COST[nb]} stone, +${SETT_VP[nb]} victory point${SETT_VP[nb] === 1 ? "" : "s"})` });
      }
    }
    if (f === 'owl' && s.actionsLeft > 0) {
      if (!s.flags.hatched && nb > 0 && supply(s, f) > 0) out.push({ type: 'hatch', label: 'Hatch: +1 owl at each nest' });
      if (nb < 4) for (let r = 0; r < N; r++)
        if (critters(s, r, f) && freeSlots(s, r) > 0 && rules(s, f, r) && costCard(p, REGIONS[r].terrain))
          out.push({ type: 'build', region: r, label: `Build a nest in ${RN(r)} (pay a ${REGIONS[r].terrain} card)` });
    }
    if (f === 'rabbit' && s.actionsLeft > 0 && supply(s, f) > 0) {
      for (let r = 0; r < N; r++) if (critters(s, r, f) && costCard(p, REGIONS[r].terrain))
        out.push({ type: 'burst', region: r, label: `Burrow burst in ${RN(r)}: +3 rabbits (pay a ${REGIONS[r].terrain} card)` });
    }
    if (f === 'fox' && s.actionsLeft > 0) {
      for (let r = 0; r < N; r++) {
        if (!critters(s, r, f)) continue;
        for (const q of s.players) if (q.faction !== f && !s.flags['raid-' + q.faction] && pieces(s, r, q.faction) > 0) {
          const loot = raidLoot(q);
          if (loot) out.push({ type: 'raid', region: r, target: q.faction, label: `Raid the ${fname(q.faction)} in ${RN(r)}: steal ${loot}, +1 victory point` });
        }
      }
    }
    if (f === 'hedgehog' && !s.flags.collected) {
      for (const t of TERRAINS) if (setCards(p, t)) out.push({ type: 'collect', set: t, label: `Collect 3 ${t} cards: +5 victory points` });
      if (setCards(p, 'mixed')) out.push({ type: 'collect', set: 'mixed', label: 'Collect a meadow, marsh and grove: +3 victory points' });
    }
    if (f === 'frog' && s.actionsLeft > 0 && !s.flags.flooded) {
      for (let r = 0; r < N; r++) if (!wetS(s, r) && ADJ[r].some(a => buildingsOf(s, a, f))) out.push({ type: 'flood', region: r, label: `Flood ${RN(r)}: wet until your next turn` });
    }
    if (f === 'mole' && s.actionsLeft > 0) {
      for (let r = 0; r < N; r++) if (buildingsOf(s, r, f)) for (const q of s.players)
        if (q.faction !== f && buildingsOf(s, r, q.faction)) out.push({ type: 'undermine', region: r, target: q.faction, label: `Undermine the ${fname(q.faction)} ${FACTIONS[q.faction].building} in ${RN(r)}: both collapse, +2 victory points` });
    }
    if ((f === 'hedgehog' || f === 'frog' || f === 'mole') && s.actionsLeft > 0) {
      if (f === 'hedgehog' && supply(s, f) > 0)
        for (let r = 0; r < N; r++) if (buildingsOf(s, r, f)) out.push({ type: 'raise', region: r, label: `Raise 2 hedgehogs at ${RN(r)}` });
      const B = FACTIONS[f].building;
      if (nb < FACTIONS[f].maxB) for (let r = 0; r < N; r++) {
        const ok = f === 'mole' ? critters(s, r, f) > 0 : rules(s, f, r) && (f !== 'frog' || wetS(s, r));
        if (ok && freeSlots(s, r) > 0 && costCard(p, REGIONS[r].terrain))
          out.push({ type: 'build', region: r, label: `Build a ${B} in ${RN(r)} (pay a ${REGIONS[r].terrain} card)` });
      }
    }
    if (f === 'otter') {
      if (p.coins >= OTTER_COST.hire && supply(s, f) > 0)
        for (let r = 0; r < N; r++) if (buildingsOf(s, r, f)) out.push({ type: 'hire', region: r, label: `Hire 2 otters at ${RN(r)} (2 coins)` });
      if (p.coins >= OTTER_COST.post && nb < 5)
        for (let r = 0; r < N; r++) if (RIVERSIDE[r] && critters(s, r, f) && freeSlots(s, r) > 0 && costCard(p, REGIONS[r].terrain))
          out.push({ type: 'build', region: r, label: `Open a trading post in ${RN(r)} (3 coins + ${REGIONS[r].terrain} card)` });
    }
    return out;
  }

  const KEYS = ['type', 'card', 'region', 'from', 'to', 'target', 'set'];
  const same = (a, b) => KEYS.every(k => (a[k] === undefined ? undefined : a[k]) === (b[k] === undefined ? undefined : b[k]));

  function apply(s, f, a) {
    const m = listActions(s, f).find(x => same(x, a));
    if (!m) throw new Error('That action is not allowed right now.');
    const p = P(s, f), RN = i => REGIONS[i].name;
    s.seq++;
    switch (a.type) {
      case 'discard': { const c = takeCard(s, p, a.card); log(s, `${fname(f)} discard ${cardName(c)}.`); if (p.hand.length <= handLimit(f)) nextTurn(s); break; }
      case 'end': endTurn(s); break;
      case 'card': {
        const c = takeCard(s, p, a.card);
        log(s, `${fname(f)} play ${cardName(c)}.`);
        if (c.type === 'forage') gain(s, f, 2, 'forage');
        if (c.type === 'rally') { const n = place(s, a.region, f, f === 'owl' ? 1 : 2); log(s, `+${n} ${fname(f)} in ${RN(a.region)}.`); }
        if (c.type === 'hasten') { if (f === 'otter') p.coins = Math.min(12, p.coins + 2); else s.actionsLeft++; }
        if (c.type === 'provision') draw(s, p, 2);
        if (c.type === 'pickpocket') {
          const q = P(s, a.target), [got] = q.hand.splice(Math.floor(Math.random() * q.hand.length), 1);
          p.hand.push(got); log(s, `${fname(f)} pick the ${fname(a.target)}'s pocket in ${RN(a.region)}.`);
        }
        if (c.type === 'stampede') {
          let n = 0; for (const q of s.players) if (q.faction !== f) { n += critters(s, a.region, q.faction); s.regions[a.region].c[q.faction] = 0; }
          s.regions[a.region].c[f] -= 2; log(s, `${fname(f)} stampede through ${RN(a.region)}: ${n} critters flee, ${fname(f)} lose 2.`);
        }
        if (c.type === 'sabotage') { const R = s.regions[a.region]; R.b.splice(R.b.indexOf(a.target), 1); log(s, `${fname(f)} sabotage a ${FACTIONS[a.target].building} in ${RN(a.region)}.`); gain(s, f, 1, 'sabotage'); }
        if (c.type === 'path') s.flags.path = c.terrain;
        if (c.type === 'arms') { let n = 0; for (let r = 0; r < REGIONS.length; r++) if (REGIONS[r].terrain === c.terrain && rules(s, f, r)) n += place(s, r, f, 1); log(s, `${fname(f)} answer the call: +${n}.`); }
        if (c.type === 'fortify') { s.fortify = { ...(s.fortify || {}), [f]: c.terrain }; log(s, `${fname(f)} fortify every ${c.terrain}.`); }
        if (c.type === 'moon') { draw(s, p, 1); if (f === 'otter') p.coins = Math.min(12, p.coins + 1); else s.actionsLeft++; }
        break;
      }
      case 'quarry': { const c = takeCard(s, p, a.card); p.stone++; log(s, `Badgers quarry ${cardName(c)} for 1 stone.`); break; }
      case 'trade': { const c = takeCard(s, p, a.card); p.coins++; log(s, `Otters sell ${cardName(c)} for 1 coin.`); break; }
      case 'move': {
        const n = Math.max(1, Math.min(m.max, Math.floor(Number(a.count) || m.max)));
        if (m.secret) { s.flags.path = null; log(s, `${fname(f)} take a secret path.`); } else pay(s, p, 'move');
        s.regions[a.from].c[f] -= n; s.regions[a.to].c[f] = critters(s, a.to, f) + n;
        log(s, `${fname(f)} move ${n} from ${RN(a.from)} to ${RN(a.to)}.`);
        // River tolls: rivals passing an otter post pay the otters, more on the river itself
        if (f !== 'otter' && !m.secret && P(s, 'otter') && (buildingsOf(s, a.to, 'otter') || buildingsOf(s, a.from, 'otter'))) {
          const o = P(s, 'otter'), toll = isRiver(a.from, a.to) ? 2 : 1; o.coins = Math.min(12, o.coins + toll);
          log(s, `Otters collect a ${toll}-coin toll near ${RN(buildingsOf(s, a.to, 'otter') ? a.to : a.from)}.`);
        }
        break;
      }
      case 'fight': pay(s, p, 'fight'); battle(s, f, a.target, a.region); break;
      case 'muster': {
        s.actionsLeft--; s.flags.mustered = true; let n = 0;
        s.regions.forEach((R, i) => { for (const b of R.b) if (b === f) n += place(s, i, f, 1); });
        log(s, `Badgers muster ${n} warriors.`); break;
      }
      case 'hatch': {
        s.actionsLeft--; s.flags.hatched = true; let n = 0;
        s.regions.forEach((R, i) => { for (const b of R.b) if (b === f) n += place(s, i, f, 1); });
        log(s, `Owls hatch ${n} owlets.`); break;
      }
      case 'build': {
        const nb = buildingsOnMap(s, f), t = REGIONS[a.region].terrain;
        if (f === 'badger') { p.stone -= SETT_COST[nb]; s.actionsLeft--; s.regions[a.region].b.push(f); log(s, `Badgers dig a sett in ${RN(a.region)}.`); gain(s, f, SETT_VP[nb], 'new sett'); }
        if (f === 'owl') { const c = costCard(p, t); takeCard(s, p, c.id); s.actionsLeft--; s.regions[a.region].b.push(f); log(s, `Owls build a nest in ${RN(a.region)}.`); }
        if (f === 'otter') { const c = costCard(p, t); takeCard(s, p, c.id); p.coins -= OTTER_COST.post; s.regions[a.region].b.push(f); log(s, `Otters open a trading post in ${RN(a.region)}.`); gain(s, f, 1, 'new post'); }
        if (f === 'hedgehog' || f === 'frog' || f === 'mole') {
          const c = costCard(p, t); takeCard(s, p, c.id); s.actionsLeft--; s.regions[a.region].b.push(f);
          log(s, `${fname(f)} build a ${FACTIONS[f].building} in ${RN(a.region)}.`);
          gain(s, f, 1, 'new ' + FACTIONS[f].building);
        }
        break;
      }
      case 'burst': {
        const c = costCard(p, REGIONS[a.region].terrain); takeCard(s, p, c.id); s.actionsLeft--;
        const n = place(s, a.region, f, 3); log(s, `Rabbits burst out in ${RN(a.region)}: +${n}.`); break;
      }
      case 'raid': {
        s.actionsLeft--; s.flags['raid-' + a.target] = true;
        const q = P(s, a.target), loot = raidLoot(q);
        if (loot.endsWith('stone')) q.stone--;
        else if (loot.includes('coin')) { const n = Math.min(2, q.coins); q.coins -= n; }
        else { const [c] = q.hand.splice(Math.floor(Math.random() * q.hand.length), 1); p.hand.push(c); }
        log(s, `Foxes raid the ${fname(a.target)} in ${RN(a.region)} and steal ${loot}.`); gain(s, f, 1, 'raid'); break;
      }
      case 'collect': {
        const cards = setCards(p, a.set); s.flags.collected = true;
        for (const c of cards) takeCard(s, p, c.id);
        log(s, `Hedgehogs turn in a ${a.set === 'mixed' ? 'mixed' : a.set} set.`); gain(s, f, a.set === 'mixed' ? 3 : 5, 'collection'); break;
      }
      case 'flood': { s.actionsLeft--; s.flags.flooded = true; s.flooded = a.region; log(s, `Frogs flood ${RN(a.region)}.`); break; }
      case 'undermine': {
        s.actionsLeft--; const R = s.regions[a.region];
        R.b.splice(R.b.indexOf(a.target), 1); R.b.splice(R.b.indexOf(f), 1);
        log(s, `Moles undermine the ${fname(a.target)} ${FACTIONS[a.target].building} in ${RN(a.region)}: both collapse.`); gain(s, f, 2, 'undermine'); break;
      }
      case 'raise': { s.actionsLeft--; const n = place(s, a.region, f, 2); log(s, `Hedgehogs raise ${n} in ${RN(a.region)}.`); break; }
      case 'hire': {
        p.coins -= OTTER_COST.hire; const n = place(s, a.region, f, 2); log(s, `Otters hire ${n} in ${RN(a.region)}.`); break;
      }
    }
    return s;
  }

  // ---------- battle ----------
  function removeHits(s, f, r, hits, by, hunting, prey) {
    const R = s.regions[r]; let rc = 0, rb = 0;
    if (hits > 0 && s.fortify && s.fortify[f] === REGIONS[r].terrain) { hits--; log(s, `${fname(f)} are fortified: 1 hit blocked.`); }
    while (hits > 0 && (R.c[f] || 0) > 0) { R.c[f]--; hits--; rc++; }
    while (hits > 0) { const i = R.b.indexOf(f); if (i < 0) break; R.b.splice(i, 1); hits--; rb++; }
    let why = [];
    if (rb) why.push(`${rb} ${FACTIONS[f].building} destroyed`);
    if (hunting && rc) why.push(prey ? 'hunting prey' : 'hunt');
    gain(s, by, rb + (hunting && rc ? (prey ? Math.min(2, rc) : 1) : 0), why.join(', '));
    return { rc, rb };
  }
  const diceFor = (s, f, r) => f === 'owl' ? Math.min(4, critters(s, r, f) * 2) : Math.min(3, critters(s, r, f));
  const roll = n => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));

  function battle(s, att, def, r) {
    const ap = P(s, att), dp = P(s, def), t = REGIONS[r].terrain;
    const res = { region: r, att, def, attRolls: [], defRolls: [], notes: [], seq: s.seq };
    s.lastBattle = res;
    log(s, `⚔ ${fname(att)} attack ${fname(def)} in ${REGIONS[r].name}.`);
    const amb = dp.hand.find(c => c.type === 'ambush' && c.terrain === t);
    if (amb) {
      takeCard(s, dp, amb.id);
      const counter = ap.hand.find(c => c.type === 'ambush' && c.terrain === t);
      if (counter) { takeCard(s, ap, counter.id); res.notes.push('Ambush! …countered by an ambush of their own.'); log(s, `${fname(def)} spring an ambush, but ${fname(att)} counter it.`); }
      else {
        const x = removeHits(s, att, r, 2, def, false);
        res.notes.push(`Ambush! ${fname(att)} lose ${x.rc + x.rb}.`); log(s, `${fname(def)} spring an ambush: 2 hits.`);
        if (!critters(s, r, att) || s.winner) { res.notes.push('The attack is broken.'); return; }
      }
    }
    const defCritters = critters(s, r, def);
    const ad = diceFor(s, att, r);
    const dd = defCritters ? diceFor(s, def, r) + (buildingsOf(s, r, def) ? 1 : 0) : 0;
    res.attRolls = roll(ad); res.defRolls = roll(dd);
    const defNeed = def === 'badger' ? 3 : 4;
    let ah = res.attRolls.filter(x => x >= 4).length, dh = res.defRolls.filter(x => x >= defNeed).length;
    if (!defCritters) { ah++; res.notes.push('Defenseless: +1 hit.'); }
    if (def === 'hedgehog' && defCritters) { dh++; res.notes.push('Spines: +1 hit.'); }
    if (def === 'badger' && ah > 0 && dp.stone > 0 && buildingsOf(s, r, 'badger')) {
      const w = Math.min(2, ah, dp.stone); dp.stone -= w; ah -= w;
      res.notes.push(`Stone walls: ${w} hit${w === 1 ? '' : 's'} blocked.`); log(s, `Badgers spend ${w} stone on their walls.`);
    }
    res.attHits = ah; res.defHits = dh;
    const xd = removeHits(s, def, r, ah, att, att === 'owl', att === 'owl' && s.prey === def);
    const xa = removeHits(s, att, r, dh, def, false);
    res.defLost = xd.rc + xd.rb; res.attLost = xa.rc + xa.rb;
    res.notes.push(`${fname(att)} deal ${ah} hit${ah === 1 ? '' : 's'}, ${fname(def)} deal ${dh}.`);
    log(s, `Rolls: ${fname(att)} [${res.attRolls.join(' ')}] vs ${fname(def)} [${res.defRolls.join(' ')}] → ${fname(def)} lose ${xd.rc + xd.rb}, ${fname(att)} lose ${xa.rc + xa.rb}.`);
  }

  // ---------- view ----------
  function viewFor(s, f) {
    const v = JSON.parse(JSON.stringify(s));
    v.deckCount = s.deck.length; delete v.deck;
    v.discardCount = s.discard.length; delete v.discard;
    v.players.forEach(p => { p.handCount = p.hand.length; if (p.faction !== f) p.hand = []; });
    v.log = s.log.slice(-60);
    v.me = f || null;
    v.actions = f ? listActions(s, f) : [];
    v.season = season(s);
    return v;
  }

  // The current map for a game state: clearings, paths, river, rule. Old states without a map are Autumn.
  const mapOf = s => COMPILED[(s && s.map) || 'autumn'] || COMPILED.autumn;
  const api = {
    MAPS: COMPILED, MAP_KEYS, mapOf,
    TERRAINS, REGIONS, EDGES, RIVER, ADJ, RIVERSIDE, FACTIONS, FACTION_KEYS, CARD_TYPES, WIN, MAX_ROUNDS, HAND_LIMIT,
    SETT_COST, SETT_VP, OTTER_COST, OWL_NEST_VP, handLimit, chorus, wet,
    newGame, listActions, apply, viewFor, ruler, rules, critters, buildingsOf, pieces, supply, buildingsOnMap,
    ruledCount, season, isRiver, within2, cardName, freeSlots, P,
  };
  // Functions that take a game state first switch the rules to that game's map.
  for (const k of ['listActions', 'apply', 'viewFor', 'ruler', 'rules', 'critters', 'buildingsOf', 'pieces', 'supply', 'buildingsOnMap', 'ruledCount', 'season', 'freeSlots', 'chorus']) {
    const fn = api[k]; api[k] = (s, ...a) => { use(s); return fn(s, ...a); };
  }
  root.Engine = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
