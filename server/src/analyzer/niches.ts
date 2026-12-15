import type { Niche } from "./types";

type C = [name: string, url: string, score: number, traffic: "Low" | "Medium" | "High" | "Very High", price: "Budget" | "Average" | "Premium", strength: string];

export interface NicheInfo {
  label: string;
  keywords: RegExp;
  audience: string;
  priceBands: [number, number]; // below first = budget, above second = premium
  competitors: C[];
  copy: { headline: [string, string]; product: [string, string]; cta: [string, string] };
}

export const NICHES: Record<Niche, NicheInfo> = {
  fashion: {
    label: "Apparel & Fashion",
    keywords: /apparel|fashion|clothing|wear|dress|denim|tee|jacket|outfit|streetwear|boutique/i,
    audience: "style-conscious shoppers aged 22–40",
    priceBands: [35, 120],
    competitors: [
      ["Everlane", "https://www.everlane.com", 8.6, "Very High", "Average", "Radical price transparency builds trust on every product page"],
      ["Reformation", "https://www.thereformation.com", 8.5, "Very High", "Premium", "Sustainability score shown per item drives conversions"],
      ["Quince", "https://www.quince.com", 8.2, "Very High", "Budget", "Side-by-side 'vs. traditional retail' price comparisons"],
      ["Taylor Stitch", "https://www.taylorstitch.com", 7.9, "High", "Premium", "Crowdfunded 'Workshop' pre-orders create urgency"],
      ["Buck Mason", "https://www.buckmason.com", 7.7, "High", "Premium", "Editorial lifestyle photography with tight fit guides"],
      ["Faherty", "https://fahertybrand.com", 7.6, "High", "Premium", "Strong storytelling around family-founded heritage"],
      ["Outerknown", "https://www.outerknown.com", 7.4, "Medium", "Premium", "Lifetime 'Blanket Shirt' guarantee"],
      ["Pact", "https://wearpact.com", 7.2, "High", "Budget", "Organic certifications displayed prominently"],
      ["Kotn", "https://kotn.com", 7.0, "Medium", "Average", "Impact stats tied to every purchase"],
      ["Mott & Bow", "https://mottandbow.com", 6.8, "Medium", "Average", "Excellent denim fit quiz"],
    ],
    copy: {
      headline: ["New Collection Available Now", "Wardrobe staples you'll reach for every single day — built to last, priced fairly."],
      product: ["This shirt is made of cotton and comes in many colors.", "Woven from 100% long-staple organic cotton, this shirt softens with every wash and keeps its shape after 50+ cycles."],
      cta: ["Buy", "Find My Fit →"],
    },
  },
  beauty: {
    label: "Beauty & Skincare",
    keywords: /beauty|skin|serum|cosmetic|makeup|glow|lip|spf|skincare|hair|fragrance/i,
    audience: "skincare enthusiasts aged 18–38",
    priceBands: [18, 60],
    competitors: [
      ["Glossier", "https://www.glossier.com", 8.7, "Very High", "Average", "Community-driven UGC on nearly every product page"],
      ["Rare Beauty", "https://www.rarebeauty.com", 8.5, "Very High", "Average", "Shade finder and mission-led brand story"],
      ["The Ordinary", "https://theordinary.com", 8.3, "Very High", "Budget", "Regimen builder that recommends routines"],
      ["Tatcha", "https://www.tatcha.com", 8.1, "High", "Premium", "Luxury sampling program lowers purchase risk"],
      ["Summer Fridays", "https://summerfridays.com", 7.9, "High", "Average", "Viral hero product with bundle upsells"],
      ["Youth To The People", "https://www.youthtothepeople.com", 7.8, "High", "Average", "Ingredient education for every SKU"],
      ["Drunk Elephant", "https://www.drunkelephant.com", 7.7, "High", "Premium", "'Clean-compatible' filter navigation"],
      ["ColourPop", "https://colourpop.com", 7.5, "Very High", "Budget", "Aggressive collab drops and free-shipping thresholds"],
      ["Kosas", "https://kosas.com", 7.3, "Medium", "Average", "Before/after photo reviews"],
      ["Versed", "https://versedskin.com", 7.0, "Medium", "Budget", "Clear 'skin concern' shopping paths"],
    ],
    copy: {
      headline: ["Welcome to our skincare shop", "Clinically-backed skincare that gets you to your best skin in 28 days — or your money back."],
      product: ["Our serum is great for all skin types.", "Formulated with 10% niacinamide and zinc, this lightweight serum visibly reduces pores and redness in 4 weeks — dermatologist tested on sensitive skin."],
      cta: ["Add to cart", "Start My Routine"],
    },
  },
  tech: {
    label: "Tech Accessories & Gadgets",
    keywords: /tech|gadget|charger|phone|case|cable|audio|headphone|keyboard|usb|wireless|electronic|smart/i,
    audience: "early adopters and remote professionals aged 20–45",
    priceBands: [25, 90],
    competitors: [
      ["Anker", "https://www.anker.com", 8.5, "Very High", "Average", "Spec comparison tables that answer buyer questions"],
      ["Peak Design", "https://www.peakdesign.com", 8.4, "High", "Premium", "Lifetime warranty displayed on every product"],
      ["Nomad", "https://nomadgoods.com", 8.2, "High", "Premium", "Premium materials storytelling with macro photography"],
      ["Casetify", "https://www.casetify.com", 8.0, "Very High", "Average", "Customizer that drives personalization upsells"],
      ["Bellroy", "https://bellroy.com", 7.9, "High", "Premium", "Interactive 'slim your wallet' demos"],
      ["Satechi", "https://satechi.net", 7.6, "Medium", "Average", "Device-compatibility filters"],
      ["Twelve South", "https://www.twelvesouth.com", 7.5, "Medium", "Premium", "Apple-ecosystem focused bundles"],
      ["Native Union", "https://www.nativeunion.com", 7.3, "Medium", "Average", "Design-led lifestyle merchandising"],
      ["Mous", "https://www.mous.co", 7.2, "Medium", "Average", "Drop-test video proof"],
      ["ESR", "https://www.esrtech.com", 6.9, "Medium", "Budget", "Value bundles for new phone launches"],
    ],
    copy: {
      headline: ["The best gadgets online", "Gear that keeps up with you — faster charging, fewer cables, 2-year warranty."],
      product: ["This charger is fast and works with many phones.", "Charges an iPhone 16 to 50% in 25 minutes and powers your laptop, phone, and earbuds at once — all from one pocket-sized 65W brick."],
      cta: ["Shop", "Upgrade My Setup"],
    },
  },
  home: {
    label: "Home & Living",
    keywords: /home|bedding|sheet|furniture|kitchen|cookware|decor|candle|towel|sofa|living/i,
    audience: "homeowners and renters aged 25–50",
    priceBands: [40, 180],
    competitors: [
      ["Parachute", "https://www.parachutehome.com", 8.5, "High", "Premium", "Room-styled photography with shop-the-look"],
      ["Brooklinen", "https://www.brooklinen.com", 8.4, "Very High", "Average", "Bundle builder with visible savings"],
      ["Our Place", "https://fromourplace.com", 8.3, "High", "Average", "Hero product with video-first PDPs"],
      ["Caraway", "https://www.carawayhome.com", 8.1, "High", "Premium", "Non-toxic comparison charts"],
      ["Burrow", "https://burrow.com", 7.8, "High", "Premium", "Modular configurator"],
      ["Article", "https://www.article.com", 7.8, "High", "Average", "Clear delivery-date estimator"],
      ["Boll & Branch", "https://www.bollandbranch.com", 7.6, "Medium", "Premium", "30-night trial guarantee"],
      ["Floyd", "https://floydhome.com", 7.3, "Medium", "Premium", "Made-in-USA story"],
      ["Snowe", "https://www.snowehome.com", 7.0, "Low", "Average", "Curated starter sets"],
      ["Great Jones", "https://greatjonesgoods.com", 6.9, "Medium", "Average", "Playful brand voice"],
    ],
    copy: {
      headline: ["Shop home products", "Make home the best part of your day — designed pieces, 100-night trial, free returns."],
      product: ["Soft sheets made of cotton.", "Our stonewashed linen sheets get softer every wash, regulate temperature year-round, and come with a 100-night 'sleep on it' trial."],
      cta: ["Buy now", "Build My Bundle"],
    },
  },
  fitness: {
    label: "Fitness & Activewear",
    keywords: /fitness|gym|yoga|workout|athletic|activewear|protein|sport|training|run/i,
    audience: "active lifestyle shoppers aged 18–40",
    priceBands: [30, 100],
    competitors: [
      ["Gymshark", "https://www.gymshark.com", 8.6, "Very High", "Average", "Athlete-led content and launch drops"],
      ["Alo Yoga", "https://www.aloyoga.com", 8.5, "Very High", "Premium", "Studio-quality lifestyle imagery"],
      ["Vuori", "https://vuoriclothing.com", 8.4, "Very High", "Premium", "Fabric tech explained with icons"],
      ["Ten Thousand", "https://www.tenthousand.cc", 8.0, "High", "Premium", "Tested-by-athletes proof"],
      ["Rhone", "https://www.rhone.com", 7.8, "High", "Premium", "Performance stats per garment"],
      ["Set Active", "https://setactive.co", 7.6, "High", "Average", "Color-drop scarcity"],
      ["Outdoor Voices", "https://www.outdoorvoices.com", 7.3, "Medium", "Average", "Community 'Doing Things' events"],
      ["Hyperice", "https://hyperice.com", 7.3, "Medium", "Premium", "Pro-athlete endorsements"],
      ["Whoop", "https://www.whoop.com", 7.2, "High", "Premium", "Membership-based value framing"],
      ["Bandier", "https://www.bandier.com", 6.9, "Medium", "Premium", "Curated multi-brand edits"],
    ],
    copy: {
      headline: ["Workout clothes for everyone", "Train harder, recover faster — squat-proof gear tested by 10,000+ athletes."],
      product: ["Comfortable leggings for the gym.", "Sweat-wicking, 4-way stretch leggings with a no-roll high waist — squat-tested and pocketed for your phone."],
      cta: ["Shop now", "Gear Up for Your Next PR"],
    },
  },
  jewelry: {
    label: "Jewelry & Accessories",
    keywords: /jewel|ring|necklace|earring|bracelet|gold|silver|diamond|pendant/i,
    audience: "gift buyers and self-purchasers aged 22–45",
    priceBands: [40, 200],
    competitors: [
      ["Mejuri", "https://mejuri.com", 8.6, "Very High", "Average", "'Fine jewelry for everyday' positioning"],
      ["Monica Vinader", "https://www.monicavinader.com", 8.3, "High", "Premium", "Free engraving upsell"],
      ["Missoma", "https://www.missoma.com", 8.2, "High", "Average", "Layering guides and stacked looks"],
      ["Brilliant Earth", "https://www.brilliantearth.com", 8.1, "High", "Premium", "Ethical sourcing badges"],
      ["Kendra Scott", "https://www.kendrascott.com", 8.0, "Very High", "Average", "Color bar customization"],
      ["Gorjana", "https://www.gorjana.com", 7.8, "High", "Average", "Stack builder"],
      ["Catbird", "https://www.catbirdnyc.com", 7.5, "Medium", "Premium", "Iconic welded forever bracelets"],
      ["Ana Luisa", "https://www.analuisa.com", 7.3, "High", "Budget", "Price-vs-luxury comparisons"],
      ["Astrid & Miyu", "https://www.astridandmiyu.com", 7.2, "Medium", "Average", "In-store piercing booking"],
      ["Pura Vida", "https://www.puravidabracelets.com", 7.0, "High", "Budget", "Charity collabs"],
    ],
    copy: {
      headline: ["Beautiful jewelry for sale", "Fine jewelry made to be worn every day — 14k solid gold, lifetime warranty."],
      product: ["Gold necklace, very pretty.", "Hand-polished in 14k solid gold, this dainty chain won't tarnish, turn your skin green, or leave your neck — ever."],
      cta: ["Add", "Gift It Today"],
    },
  },
  pets: {
    label: "Pet Products",
    keywords: /pet|dog|cat|puppy|kitten|treat|leash|collar|paw/i,
    audience: "devoted pet parents aged 25–50",
    priceBands: [15, 70],
    competitors: [
      ["The Farmer's Dog", "https://www.thefarmersdog.com", 8.6, "Very High", "Premium", "Personalized plan quiz"],
      ["BarkBox", "https://www.barkbox.com", 8.4, "Very High", "Average", "Themed subscription boxes"],
      ["Wild One", "https://wildone.com", 8.2, "High", "Premium", "Design-led kits"],
      ["Ollie", "https://www.myollie.com", 8.0, "High", "Premium", "Vet-backed nutrition claims"],
      ["Fi", "https://tryfi.com", 7.8, "High", "Premium", "GPS collar demo videos"],
      ["Zesty Paws", "https://zestypaws.com", 7.7, "High", "Average", "Subscribe-and-save default"],
      ["Petlab Co", "https://petlabco.com", 7.5, "High", "Average", "Review volume on supplements"],
      ["Maxbone", "https://maxbone.com", 7.2, "Medium", "Premium", "Fashion-forward styling"],
      ["Fable Pets", "https://fablepets.com", 7.0, "Low", "Premium", "Minimalist design story"],
      ["Kurgo", "https://kurgo.com", 6.8, "Medium", "Average", "Crash-test certifications"],
    ],
    copy: {
      headline: ["Products for your pets", "Happier, healthier pets — vet-approved essentials delivered to your door."],
      product: ["Good treats for dogs.", "Single-ingredient, freeze-dried salmon treats your dog will sit, stay, and roll over for — packed with omega-3s for a shinier coat."],
      cta: ["Buy", "Treat My Pet"],
    },
  },
  food: {
    label: "Cooking & Food",
    keywords: /cook|recipe|food|kitchen|spice|sauce|coffee|tea|snack|bake|chef|gourmet|olive oil|grocery/i,
    audience: "home cooks and food lovers aged 25–55",
    priceBands: [15, 80],
    competitors: [
      ["Our Place", "https://fromourplace.com", 8.5, "High", "Average", "Video-first recipes on every product page"],
      ["Made In", "https://madeincookware.com", 8.4, "High", "Premium", "Chef endorsements and pro-kitchen proof"],
      ["Caraway", "https://www.carawayhome.com", 8.2, "High", "Premium", "Non-toxic comparison charts"],
      ["Fly By Jing", "https://flybyjing.com", 8.0, "High", "Average", "Bold brand story with recipe ideas"],
      ["Omsom", "https://omsom.com", 7.8, "Medium", "Average", "Starter bundles with cooking guides"],
      ["Diaspora Co.", "https://www.diasporaco.com", 7.7, "Medium", "Premium", "Single-origin sourcing transparency"],
      ["Brightland", "https://brightland.co", 7.6, "Medium", "Premium", "Gift-ready packaging photography"],
      ["Hedley & Bennett", "https://www.hedleyandbennett.com", 7.4, "Medium", "Average", "Restaurant-tested aprons and gear"],
      ["Burlap & Barrel", "https://www.burlapandbarrel.com", 7.2, "Medium", "Average", "Farmer-partner stories per spice"],
      ["Graza", "https://www.graza.co", 7.1, "Medium", "Average", "Squeeze-bottle hero product with playful copy"],
    ],
    copy: {
      headline: ["Quality kitchen products", "Cook like a chef at home — tools and ingredients loved by 50,000+ home cooks."],
      product: ["Good pan for cooking.", "This non-stick ceramic pan heats evenly in 90 seconds, goes from stove to oven, and cleans with one wipe — no toxic coatings."],
      cta: ["Buy", "Start Cooking"],
    },
  },
  general: {
    label: "General DTC Retail",
    keywords: /./,
    audience: "online shoppers aged 25–45",
    priceBands: [30, 120],
    competitors: [
      ["Allbirds", "https://www.allbirds.com", 8.5, "Very High", "Average", "Material-first storytelling"],
      ["Warby Parker", "https://www.warbyparker.com", 8.5, "Very High", "Average", "Home try-on removes purchase risk"],
      ["Away", "https://www.awaytravel.com", 8.3, "High", "Premium", "100-day trial and lifetime warranty"],
      ["Bombas", "https://bombas.com", 8.2, "Very High", "Average", "One-purchased, one-donated mission"],
      ["Huckberry", "https://huckberry.com", 8.0, "High", "Average", "Editorial journal that drives traffic"],
      ["Brooklinen", "https://www.brooklinen.com", 7.9, "High", "Average", "Bundle savings"],
      ["Casper", "https://casper.com", 7.7, "High", "Premium", "Sleep quiz recommendations"],
      ["Native", "https://www.nativecos.com", 7.5, "High", "Budget", "Scent-of-the-month drops"],
      ["Quip", "https://www.getquip.com", 7.2, "Medium", "Budget", "Subscription refill model"],
      ["Ridge", "https://ridge.com", 7.1, "High", "Average", "Video-led product demos"],
    ],
    copy: {
      headline: ["Welcome to our store", "Better everyday products, made to last — free shipping and 60-day returns."],
      product: ["High quality product at a good price.", "Built from premium materials and tested to outlast the alternatives, it solves the one problem you deal with every day."],
      cta: ["Submit", "Get Yours Today"],
    },
  },
};

export function detectNiche(text: string): Niche {
  const order: Niche[] = ["jewelry", "pets", "food", "beauty", "fitness", "tech", "home", "fashion"];
  let best: Niche = "general";
  let bestCount = 0;
  for (const n of order) {
    const re = new RegExp(NICHES[n].keywords.source, "gi");
    const count = (text.match(re) || []).length;
    if (count > bestCount) {
      best = n;
      bestCount = count;
    }
  }
  return best;
}
