/*
  THE CATALOG. This is the only file you edit to add, change or sell a piece.

  Newest piece goes FIRST.

  For each piece:
    id        short name used in the web address, lowercase with hyphens, never reuse one
    title     the title of the piece
    year      year it was finished
    subject   which gallery room the piece hangs in. Must match one of the room names
              in SITE.rooms below: "Landscapes", "Portraits" or "Icons"
    medium    for example "Oil on canvas"
    size      width and height of the original in inches (proportional to artwork)
    frame     optional 3D frame style: "charcoal" (default), "walnut", "self" (already framed),
              or "cutout" (carved wooden icon silhouette on transparent PNG)
    image     path to the photo, put photos in images/works/
    photo     optional pixel width and height of the photo. Add it when the photo is not the
              same shape as the real size, so the 3D gallery does not stretch the picture
    alt       one sentence describing the picture for people who cannot see it
    pigments  the five main paint colors in the piece, each with its name and color code.
              These are the swatches shown beside the painting, and the darkest one
              colors the buttons on that painting's page.
    story     a few sentences from the artist about the piece
    original  price in dollars, sold true or false, and the Stripe Payment Link
              (a sold piece only needs { sold: true })
              (remove the whole "original" block if the original was never for sale)
    prints    list of prints, each with its paper (or canvas), size, price and own Stripe Payment Link
              (use [] if there are no prints)
    printNote optional line shown under the print sizes

  NOTE: Artwork photos are real works by Mira K. Titles, dimensions, stories, and prices
  below are placeholders until confirmed with the artist.
*/

window.SITE = {
  artist: "Mira K",
  // The contact form sends to this address through formsubmit.co. 
  email: "mira@mirakgallery.com",
  instagram: "",
  // true shows the preview strip at the top of every page. Set false once prices and details are confirmed.
  preview: true,

  // The rooms of the 3D gallery on the home page, in walking order.
  rooms: ["Landscapes", "Portraits", "Icons"],

  // Short curatorial wall notes shown inside each 3D room.
  roomNotes: {
    Landscapes: "Mountain meadows and quiet valleys in oil, from nature and memory.",
    Portraits: "Intimate portraits of cherished companions and family, rendered patiently in oil and pastel.",
    Icons: "Traditional Orthodox iconography in gold leaf, tempera, and oil on panel and canvas, including hand-carved wooden icon frames."
  },

  // SAMPLE SALES CLAIMS. Confirm each one with the artist or rewrite it before launch.
  originalNote: "One of a kind and signed by the artist.",
  commissionNote: "Have a painting of your own made by the artist. Tell her what you have in mind and she will reply with a price.",
  originalsBlurb: "Each original is the one and only. It is signed, packed by hand and shipped insured. Once it sells, it is gone.",
  printsBlurb: "Each print is created to bring the beauty and emotion of the original artwork into your space."
};

window.WORKS = [
  /* ===================== LANDSCAPES (1 work) ===================== */
  {
    id: "alpine-meadow-gate",
    title: "Open Gate to the Valley",
    year: 2026,
    subject: "Landscapes",
    medium: "Oil on canvas",
    size: { w: 18, h: 24 },
    frame: "charcoal",
    image: "images/works/alpine-meadow-gate.jpg",
    alt: "Sunlit green mountain meadow framed by spruce branches, with an open wooden gate, pebble brook, and snow-covered peaks in the distance.",
    pigments: [
      { name: "Olive umber", hex: "#4A4630" },
      { name: "Sap green", hex: "#80772C" },
      { name: "Meadow chartreuse", hex: "#9E9B11" },
      { name: "Cerulean blue", hex: "#9DB5D0" },
      { name: "Alpine mist", hex: "#C0D5EC" }
    ],
    story: "Looking out beneath overhanging spruce boughs across a bright green pasture, a weathered wooden gate standing open beside a clear mountain stream.",
    original: { sold: true },
    prints: [
      { paper: "Museum-quality cotton paper", size: "11 x 14 in", price: 75, link: "" },
      { paper: "Museum-quality cotton paper", size: "18 x 24 in", price: 165, link: "" },
      { paper: "Premium canvas", size: "11 x 14 in", price: 150, link: "" },
      { paper: "Premium canvas", size: "18 x 24 in", price: 300, link: "" },
      { paper: "Premium canvas", size: "30 x 40 in", price: 550, link: "" }
    ]
  },

  /* ===================== PORTRAITS (4 works) ===================== */
  {
    id: "portrait-lavender-sling",
    title: "Gina",
    year: 2026,
    subject: "Portraits",
    medium: "Oil on canvas",
    size: { w: 20, h: 24 },
    frame: "charcoal",
    image: "images/works/portrait-lavender-sling.jpg",
    photo: { w: 1200, h: 1400 },
    alt: "Oil portrait of a chestnut-and-cream dog resting its paws over a soft lavender sling against a misty gray-blue background.",
    pigments: [
      { name: "Burnt umber", hex: "#472C16" },
      { name: "Burnt sienna", hex: "#88562E" },
      { name: "Warm taupe", hex: "#8F7467" },
      { name: "Soft lavender", hex: "#B599A3" },
      { name: "Warm cream", hex: "#D7C0AF" }
    ],
    story: "A 2026 oil portrait capturing a quiet, watchful expression and curled paws draped over a favorite carrier.",
    original: { sold: true },
    prints: []
  },
  {
    id: "portrait-red-collar",
    title: "Puppy Gina",
    year: 2026,
    subject: "Portraits",
    medium: "Oil on canvas",
    size: { w: 12, h: 16 },
    frame: "charcoal",
    image: "images/works/portrait-red-collar.jpg",
    photo: { w: 1106, h: 1574 },
    alt: "Detailed oil portrait of a fluffy chestnut-and-white dog wearing a red collar against a cool slate-blue studio background.",
    pigments: [
      { name: "Chestnut umber", hex: "#5B3220" },
      { name: "Raw sienna", hex: "#925E3B" },
      { name: "Collar crimson", hex: "#9B2930" },
      { name: "Payne mist", hex: "#95A3B0" },
      { name: "Ivory wool", hex: "#D3C1AA" }
    ],
    story: "Painted with fine layered brushwork to capture every curled lock of fur and the warm light in dark brown eyes.",
    original: { sold: true },
    prints: []
  },
  {
    id: "portrait-white-tee",
    title: "Young Man in White",
    year: 2024,
    subject: "Portraits",
    medium: "Pastel",
    size: { w: 12, h: 16 },
    frame: "charcoal",
    image: "images/works/portrait-white-tee.jpg",
    alt: "Soft portrait of a smiling young man in a white crew-neck shirt against a neutral studio background.",
    pigments: [
      { name: "Warm charcoal", hex: "#534A3E" },
      { name: "Studio umber", hex: "#6E6458" },
      { name: "Flesh ochre", hex: "#9C7255" },
      { name: "Neutral gray", hex: "#9A9C9A" },
      { name: "Light sienna", hex: "#B99C8B" }
    ],
    story: "An intimate portrait study focused on gentle skin tones and calm studio light.",
    original: { sold: true },
    prints: []
  },
  {
    id: "portrait-blue-polo",
    title: "Portrait in Pale Blue",
    year: 2024,
    subject: "Portraits",
    medium: "Pastel",
    size: { w: 12, h: 16 },
    frame: "charcoal",
    image: "images/works/portrait-blue-polo.jpg",
    alt: "Portrait of a young man with clear blue eyes wearing a pale blue collared polo shirt against a soft blue-gray background.",
    pigments: [
      { name: "Cool umber", hex: "#5C5450" },
      { name: "Slate blue", hex: "#7084A0" },
      { name: "Warm ochre", hex: "#AD9389" },
      { name: "Cerulean tint", hex: "#879DB7" },
      { name: "Pale azure", hex: "#9CB6D0" }
    ],
    story: "Built in cool slate blues and warm flesh tones to echo the clarity of the sitter's gaze.",
    original: { sold: true },
    prints: []
  },

  /* ===================== ICONS (7 works) ===================== */
  {
    id: "christ-pantocrator",
    title: "Christ",
    year: 2025,
    subject: "Icons",
    medium: "Egg tempera and gold leaf on carved wood panel",
    size: { w: 18, h: 24 },
    frame: "cutout",
    image: "images/works/christ-pantocrator.png",
    photo: { w: 1122, h: 1550 },
    alt: "Orthodox icon of Christ holding the open Gospel on burnished gold leaf, framed in a hand-carved arched oak wood frame with braided knotwork and spiral columns.",
    pigments: [
      { name: "Byzantine blue", hex: "#284B60" },
      { name: "Carved walnut", hex: "#634637" },
      { name: "Gospel crimson", hex: "#9C3734" },
      { name: "Gold ochre", hex: "#E0AE63" },
      { name: "23k gold leaf", hex: "#F6DB87" }
    ],
    story: "Christ painted in traditional Byzantine layers over genuine gold leaf, set into a hand-carved arched wooden iconostasis frame.",
    original: { sold: true },
    prints: []
  },
  {
    id: "theotokos-and-christ",
    title: "Theotokos and Christ Child",
    year: 2026,
    subject: "Icons",
    medium: "Oil on canvas",
    size: { w: 18, h: 24 },
    frame: "self",
    image: "images/works/theotokos-and-christ.jpg",
    alt: "Icon of the Mother of God holding the Christ Child in a deep crimson mantle with golden embroidery against a radiant blue halo, in a carved antique gold frame.",
    pigments: [
      { name: "Deep cerulean", hex: "#0C5679" },
      { name: "Maphorion crimson", hex: "#6B2223" },
      { name: "Antique gold", hex: "#C1782F" },
      { name: "Radiant azure", hex: "#51ABDF" },
      { name: "Warm ochre", hex: "#C69A79" }
    ],
    story: "The Mother of God and Christ Child illuminated by a radiant sky-blue aureole, pearl-beaded crowns, and gold-embroidered drapery.",
    original: { sold: true },
    printNote: "The frame in the photo is not included.",
    prints: [
      { paper: "Museum-quality cotton paper", size: "11 x 14 in", price: 75, link: "" },
      { paper: "Museum-quality cotton paper", size: "18 x 24 in", price: 165, link: "" },
      { paper: "Premium canvas", size: "11 x 14 in", price: 150, link: "" },
      { paper: "Premium canvas", size: "18 x 24 in", price: 300, link: "" },
      { paper: "Premium canvas", size: "30 x 40 in", price: 550, link: "" }
    ]
  },
  {
    id: "white-angel-gabriel",
    title: "The White Angel (St. Archangel Gabriel)",
    year: 2025,
    subject: "Icons",
    medium: "Oil on canvas",
    size: { w: 20, h: 20 },
    frame: "walnut",
    image: "images/works/white-angel-gabriel.jpg",
    alt: "Icon of Archangel Gabriel seated in radiant white robes with outstretched wings and golden halo, inspired by the medieval Mileševa fresco.",
    pigments: [
      { name: "Fresco indigo", hex: "#244354" },
      { name: "Wing umber", hex: "#5F422B" },
      { name: "Halo gold", hex: "#CA8B11" },
      { name: "Brick ochre", hex: "#C08E58" },
      { name: "Chalk white", hex: "#DDE6EA" }
    ],
    story: "Inspired by the celebrated 13th-century White Angel fresco of Mileševa Monastery, painted in crisp luminous whites, ochre masonry, and deep fresco blue.",
    original: { sold: true },
    prints: []
  },
  {
    id: "archangel-michael",
    title: "St. Archangel Michael",
    year: 2025,
    subject: "Icons",
    medium: "Egg tempera and gold leaf in carved vine wood frame",
    size: { w: 15, h: 19 },
    frame: "cutout",
    image: "images/works/archangel-michael.png",
    alt: "Gold-leaf icon of Archangel Michael holding a sword and orb in crimson cloak and armored tunic, housed in an ornate hand-carved wooden grapevine arched frame.",
    pigments: [
      { name: "Carved walnut", hex: "#5B3E31" },
      { name: "Archangel crimson", hex: "#A83537" },
      { name: "Armor sienna", hex: "#A7765A" },
      { name: "Burnished gold", hex: "#DAB37F" },
      { name: "Pale gold leaf", hex: "#F9F6CA" }
    ],
    story: "Archangel Michael rendered in luminous crimson and gold leaf, framed within a hand-carved walnut grape-and-vine crest.",
    original: { sold: true },
    prints: []
  },
  {
    id: "saint-nicholas",
    title: "St. Nicholas the Wonderworker",
    year: 2024,
    subject: "Icons",
    medium: "Oil on canvas",
    size: { w: 18, h: 24 },
    frame: "walnut",
    image: "images/works/saint-nicholas.jpg",
    photo: { w: 574, h: 868 },
    alt: "Traditional Serbian Orthodox icon of St. Nicholas wearing a white omophorion with black crosses and deep burgundy vestments on a warm gold ground.",
    pigments: [
      { name: "Burgundy red", hex: "#61342F" },
      { name: "Warm ochre", hex: "#965F37" },
      { name: "Beard silver", hex: "#88756E" },
      { name: "Icon gold", hex: "#CD9A38" },
      { name: "Omophorion chalk", hex: "#C8C0BC" }
    ],
    story: "St. Nicholas holding the jeweled Gospel book, built in fine translucent glazes over a luminous warm gold ground.",
    original: { sold: true },
    prints: []
  },
  {
    id: "saint-john-the-baptist",
    title: "St. John the Baptist",
    year: 2024,
    subject: "Icons",
    medium: "Oil on canvas",
    size: { w: 18, h: 24 },
    frame: "walnut",
    image: "images/works/saint-john-the-baptist.jpg",
    photo: { w: 548, h: 926 },
    alt: "Orthodox icon of St. John the Baptist holding a scroll and cross staff in cobalt blue and burnt orange drapery against a golden background.",
    pigments: [
      { name: "Ultramarine deep", hex: "#083D7D" },
      { name: "Burnt umber", hex: "#624949" },
      { name: "Cerulean fold", hex: "#7492B7" },
      { name: "Antique gold", hex: "#AEAB89" },
      { name: "Gold highlight", hex: "#C6C39F" }
    ],
    story: "St. John the Forerunner holding the inscribed scroll of repentance, uniting deep ultramarine folds with warm terracotta highlights.",
    original: { sold: true },
    prints: []
  },
  {
    id: "saint-george-dragon",
    title: "St. George and the Dragon",
    year: 2024,
    subject: "Icons",
    medium: "Oil on canvas",
    size: { w: 16, h: 24 },
    frame: "walnut",
    image: "images/works/saint-george-dragon.jpg",
    alt: "Dramatic painting of St. George in a flowing scarlet cloak mounted on a rearing white horse striking the dragon with a lance.",
    pigments: [
      { name: "Cavern umber", hex: "#4D3430" },
      { name: "Scarlet cloak", hex: "#B84048" },
      { name: "Stone gray", hex: "#826E69" },
      { name: "Ochre earth", hex: "#A98A7C" },
      { name: "Steed ivory", hex: "#C9C0B6" }
    ],
    story: "A dramatic narrative icon of St. George on a white charger emerging against stormy skies and rocky cliffs.",
    original: { sold: true },
    prints: []
  }
];
