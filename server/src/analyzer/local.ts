import type { Niche } from "./types";

type T = "Low" | "Medium" | "High" | "Very High";
type P = "Budget" | "Average" | "Premium";
/** [name, url, niches it fits ("general" = multi-category marketplace/retailer), score, traffic, price, strength] */
type L = [string, string, Niche[], number, T, P, string];

const g: Niche[] = ["general"];

/** Well-known online shops per country, used so a store is compared with its local market. */
export const LOCAL_STORES: Record<string, L[]> = {
  Algeria: [
    ["Jumia Algérie", "https://www.jumia.dz", g, 7.6, "Very High", "Budget", "Cash on delivery across all 58 wilayas"],
    ["Ouedkniss", "https://www.ouedkniss.com", g, 7.4, "Very High", "Budget", "Biggest local marketplace audience"],
    ["Batolis", "https://www.batolis.com", ["tech", "home", "food"], 7.0, "Medium", "Average", "Local delivery with clear price display"],
    ["Yassir Market", "https://yassir.com", ["food"], 7.3, "High", "Average", "Fast grocery delivery in big cities"],
    ["Condor Store", "https://www.condor.dz", ["tech", "home"], 7.1, "High", "Average", "Trusted national brand with warranties"],
    ["Iris Store", "https://www.iris.dz", ["tech", "home"], 6.9, "Medium", "Average", "Official manufacturer warranty"],
    ["Venus Algérie", "https://www.venus.dz", ["beauty"], 6.8, "Medium", "Budget", "Strong local beauty brand recognition"],
  ],
  Morocco: [
    ["Jumia Maroc", "https://www.jumia.ma", g, 7.7, "Very High", "Budget", "Flash sales and cash on delivery"],
    ["Marjane Mall", "https://www.marjanemall.ma", ["home", "food", "tech"], 7.5, "High", "Average", "Retail-chain trust online"],
    ["Electroplanet", "https://www.electroplanet.ma", ["tech", "home"], 7.4, "High", "Average", "Store pickup and installments"],
    ["Avito", "https://www.avito.ma", g, 7.2, "Very High", "Budget", "Huge local traffic"],
    ["LC Waikiki Maroc", "https://www.lcwaikiki.ma", ["fashion", "fitness"], 7.3, "High", "Budget", "Clear sizing and free returns in store"],
    ["Kitea", "https://www.kitea.com", ["home"], 7.1, "High", "Average", "Room-styled furniture photos"],
    ["Yves Rocher Maroc", "https://www.yves-rocher.ma", ["beauty"], 7.0, "Medium", "Average", "Gift-with-purchase offers"],
  ],
  Tunisia: [
    ["Jumia Tunisie", "https://www.jumia.com.tn", g, 7.5, "Very High", "Budget", "Cash on delivery nationwide"],
    ["Mytek", "https://www.mytek.tn", ["tech"], 7.4, "High", "Average", "Detailed specs and stock status"],
    ["Tunisianet", "https://www.tunisianet.com.tn", ["tech", "home"], 7.3, "High", "Average", "Installment payment options"],
    ["Zara Tunisie", "https://www.zara.com/tn", ["fashion"], 7.6, "High", "Average", "Polished product photography"],
    ["Parapharmacie Tunisie", "https://www.parapharmacie.tn", ["beauty"], 6.9, "Medium", "Average", "Wide skincare brand range"],
  ],
  Egypt: [
    ["Amazon Egypt", "https://www.amazon.eg", g, 8.2, "Very High", "Average", "Fast delivery and easy returns"],
    ["Noon Egypt", "https://www.noon.com/egypt-en", g, 8.0, "Very High", "Budget", "Aggressive deals and app promos"],
    ["Jumia Egypt", "https://www.jumia.com.eg", g, 7.6, "Very High", "Budget", "Cash on delivery and installments"],
    ["B.TECH", "https://btech.com", ["tech", "home"], 7.5, "High", "Average", "Installments without bank cards"],
    ["Breadfast", "https://www.breadfast.com", ["food"], 7.6, "High", "Average", "Ultra-fast grocery delivery"],
    ["Defacto Egypt", "https://www.defacto.com.eg", ["fashion"], 7.1, "High", "Budget", "Frequent seasonal sales"],
  ],
  "Saudi Arabia": [
    ["Noon", "https://www.noon.com/saudi-en", g, 8.2, "Very High", "Average", "Same-day delivery in major cities"],
    ["Amazon.sa", "https://www.amazon.sa", g, 8.3, "Very High", "Average", "Trusted checkout and returns"],
    ["Namshi", "https://www.namshi.com", ["fashion", "beauty", "fitness"], 8.0, "Very High", "Average", "Free returns and Tabby/Tamara"],
    ["Jarir", "https://www.jarir.com", ["tech"], 7.9, "Very High", "Average", "Strong local brand trust"],
    ["Extra", "https://www.extra.com", ["tech", "home"], 7.7, "High", "Average", "Installments and extended warranty"],
    ["Nahdi", "https://www.nahdionline.com", ["beauty"], 7.6, "High", "Average", "Pharmacy credibility"],
    ["Tamimi Markets", "https://shop.tamimimarkets.com", ["food"], 7.3, "Medium", "Premium", "Quality grocery delivery"],
    ["L'azurde", "https://www.lazurde.com", ["jewelry"], 7.4, "Medium", "Premium", "L'azurde gold heritage brand"],
  ],
  UAE: [
    ["Noon UAE", "https://www.noon.com/uae-en", g, 8.2, "Very High", "Average", "Fast delivery and BNPL"],
    ["Amazon.ae", "https://www.amazon.ae", g, 8.3, "Very High", "Average", "Prime same-day delivery"],
    ["Namshi", "https://www.namshi.com", ["fashion", "beauty", "fitness"], 8.0, "Very High", "Average", "Free returns"],
    ["Sharaf DG", "https://uae.sharafdg.com", ["tech"], 7.6, "High", "Average", "Price-match promises"],
    ["Home Centre", "https://www.homecentre.com", ["home"], 7.5, "High", "Average", "Room inspiration galleries"],
    ["Faces", "https://www.faces.com", ["beauty"], 7.5, "High", "Premium", "Luxury beauty brands"],
    ["Carrefour UAE", "https://www.carrefouruae.com", ["food"], 7.7, "Very High", "Average", "Scheduled grocery delivery"],
    ["Dubai Pet Food", "https://www.dubaipetfood.com", ["pets"], 7.0, "Medium", "Average", "Pet-specialist range"],
  ],
  France: [
    ["Cdiscount", "https://www.cdiscount.com", g, 7.8, "Very High", "Budget", "Price-led promotions"],
    ["Fnac", "https://www.fnac.com", ["tech"], 8.0, "Very High", "Average", "Expert reviews and store pickup"],
    ["Sézane", "https://www.sezane.com", ["fashion", "jewelry"], 8.4, "High", "Premium", "Editorial storytelling and drops"],
    ["Sephora France", "https://www.sephora.fr", ["beauty"], 8.3, "Very High", "Average", "Loyalty program and samples"],
    ["Maisons du Monde", "https://www.maisonsdumonde.com", ["home"], 7.9, "Very High", "Average", "Shop-the-room inspiration"],
    ["Decathlon", "https://www.decathlon.fr", ["fitness"], 8.2, "Very High", "Budget", "Huge reviews volume"],
    ["Cuisine Addict", "https://www.cuisineaddict.com", ["food", "home"], 7.2, "Medium", "Average", "Recipe-led cookware merchandising"],
    ["Zooplus France", "https://www.zooplus.fr", ["pets"], 7.8, "High", "Budget", "Subscription savings"],
  ],
  "United Kingdom": [
    ["ASOS", "https://www.asos.com", ["fashion"], 8.4, "Very High", "Average", "Huge range with Premier delivery"],
    ["Currys", "https://www.currys.co.uk", ["tech"], 7.9, "Very High", "Average", "Price promise and next-day delivery"],
    ["Lookfantastic", "https://www.lookfantastic.com", ["beauty"], 8.1, "Very High", "Average", "Beauty box subscription"],
    ["John Lewis", "https://www.johnlewis.com", ["home", "general"], 8.3, "Very High", "Premium", "'Never knowingly undersold' trust"],
    ["Gymshark", "https://www.gymshark.com", ["fitness"], 8.6, "Very High", "Average", "Athlete-led content"],
    ["Ocado", "https://www.ocado.com", ["food"], 8.0, "Very High", "Average", "Precise delivery slots"],
    ["Pets at Home", "https://www.petsathome.com", ["pets"], 7.8, "High", "Average", "VIP loyalty club"],
    ["Monica Vinader", "https://www.monicavinader.com", ["jewelry"], 8.3, "High", "Premium", "Free engraving"],
    ["Argos", "https://www.argos.co.uk", g, 7.9, "Very High", "Budget", "Same-day click & collect"],
  ],
  Germany: [
    ["Zalando", "https://www.zalando.de", ["fashion", "fitness"], 8.4, "Very High", "Average", "100-day free returns"],
    ["Otto", "https://www.otto.de", g, 8.0, "Very High", "Average", "Pay-later invoice option"],
    ["MediaMarkt", "https://www.mediamarkt.de", ["tech"], 7.8, "Very High", "Average", "Store pickup within hours"],
    ["Douglas", "https://www.douglas.de", ["beauty"], 8.1, "Very High", "Average", "Beauty Card loyalty"],
    ["Westwing", "https://www.westwing.de", ["home"], 7.8, "High", "Premium", "Daily curated design deals"],
    ["Zooplus", "https://www.zooplus.de", ["pets"], 8.0, "Very High", "Budget", "Savings plans"],
    ["REWE Lieferservice", "https://shop.rewe.de", ["food"], 7.6, "High", "Average", "Grocery delivery slots"],
  ],
  Spain: [
    ["El Corte Inglés", "https://www.elcorteingles.es", g, 8.0, "Very High", "Premium", "Department-store trust"],
    ["Zara", "https://www.zara.com/es", ["fashion"], 8.5, "Very High", "Average", "Minimal, image-led PDPs"],
    ["PcComponentes", "https://www.pccomponentes.com", ["tech"], 8.1, "Very High", "Average", "Detailed specs and fast shipping"],
    ["Druni", "https://www.druni.es", ["beauty"], 7.5, "High", "Budget", "Frequent beauty promos"],
    ["Tiendanimal", "https://www.tiendanimal.es", ["pets"], 7.4, "High", "Average", "Vet advice content"],
    ["Mercadona Online", "https://tienda.mercadona.es", ["food"], 7.3, "Very High", "Budget", "Trusted supermarket brand"],
  ],
  Italy: [
    ["Yoox", "https://www.yoox.com", ["fashion"], 8.1, "High", "Premium", "Designer discounts"],
    ["Unieuro", "https://www.unieuro.it", ["tech"], 7.6, "High", "Average", "Store pickup network"],
    ["Kiko Milano", "https://www.kikocosmetics.com", ["beauty"], 8.0, "Very High", "Budget", "Shade finders and promos"],
    ["Eataly", "https://www.eataly.net", ["food"], 8.0, "High", "Premium", "Regional food storytelling"],
    ["ePrice", "https://www.eprice.it", g, 7.0, "Medium", "Budget", "Price-led deals"],
  ],
  Netherlands: [
    ["Bol.com", "https://www.bol.com", g, 8.4, "Very High", "Average", "Next-day delivery and easy returns"],
    ["Coolblue", "https://www.coolblue.nl", ["tech", "home"], 8.6, "Very High", "Average", "Famous customer service"],
    ["Albert Heijn", "https://www.ah.nl", ["food"], 8.0, "Very High", "Average", "Bonus deals and recipes"],
    ["Wehkamp", "https://www.wehkamp.nl", ["fashion"], 7.7, "High", "Average", "Pay-later option"],
    ["Rituals", "https://www.rituals.com", ["beauty", "home"], 8.1, "High", "Average", "Gift sets and sensory storytelling"],
  ],
  Canada: [
    ["Canadian Tire", "https://www.canadiantire.ca", g, 7.7, "Very High", "Average", "Store pickup across Canada"],
    ["Best Buy Canada", "https://www.bestbuy.ca", ["tech"], 7.9, "Very High", "Average", "Price match guarantee"],
    ["Aritzia", "https://www.aritzia.com", ["fashion"], 8.3, "Very High", "Premium", "Strong brand imagery"],
    ["Sephora Canada", "https://www.sephora.com/ca", ["beauty"], 8.2, "High", "Average", "Loyalty rewards"],
    ["Lululemon", "https://shop.lululemon.com", ["fitness"], 8.5, "Very High", "Premium", "Fabric tech explained"],
    ["Structube", "https://www.structube.com", ["home"], 7.4, "High", "Budget", "Affordable design furniture"],
    ["PetSmart Canada", "https://www.petsmart.ca", ["pets"], 7.4, "High", "Average", "Treats loyalty program"],
    ["Voilà by Sobeys", "https://voila.ca", ["food"], 7.3, "High", "Average", "Grocery delivery windows"],
  ],
  Australia: [
    ["The Iconic", "https://www.theiconic.com.au", ["fashion", "fitness"], 8.3, "Very High", "Average", "Free returns and fast shipping"],
    ["JB Hi-Fi", "https://www.jbhifi.com.au", ["tech"], 8.0, "Very High", "Budget", "Low-price positioning"],
    ["Adore Beauty", "https://www.adorebeauty.com.au", ["beauty"], 8.0, "High", "Average", "Free samples with orders"],
    ["Koala", "https://au.koala.com", ["home"], 8.1, "High", "Average", "120-night trial"],
    ["Pet Circle", "https://www.petcircle.com.au", ["pets"], 8.0, "High", "Average", "AutoShip savings"],
    ["Woolworths", "https://www.woolworths.com.au", ["food"], 7.8, "Very High", "Average", "Rewards integration"],
    ["Catch", "https://www.catch.com.au", g, 7.3, "High", "Budget", "Daily deals"],
  ],
  India: [
    ["Flipkart", "https://www.flipkart.com", g, 8.1, "Very High", "Budget", "Big Billion Days promotions"],
    ["Myntra", "https://www.myntra.com", ["fashion", "fitness"], 8.2, "Very High", "Average", "Try-and-buy and easy returns"],
    ["Nykaa", "https://www.nykaa.com", ["beauty"], 8.3, "Very High", "Average", "Beauty content and reviews"],
    ["Croma", "https://www.croma.com", ["tech"], 7.6, "High", "Average", "No-cost EMI"],
    ["Pepperfry", "https://www.pepperfry.com", ["home"], 7.4, "High", "Average", "Design studio consultations"],
    ["BigBasket", "https://www.bigbasket.com", ["food"], 8.0, "Very High", "Average", "Slot-based grocery delivery"],
    ["CaratLane", "https://www.caratlane.com", ["jewelry"], 8.0, "High", "Average", "Try at home service"],
    ["Supertails", "https://supertails.com", ["pets"], 7.3, "Medium", "Average", "Vet consults with orders"],
  ],
  Turkey: [
    ["Trendyol", "https://www.trendyol.com", g, 8.3, "Very High", "Budget", "Flash sales and fast delivery"],
    ["Hepsiburada", "https://www.hepsiburada.com", ["tech", "general"], 8.0, "Very High", "Average", "Installment payments"],
    ["LC Waikiki", "https://www.lcw.com", ["fashion"], 7.7, "Very High", "Budget", "Affordable family fashion"],
    ["Gratis", "https://www.gratis.com", ["beauty"], 7.4, "High", "Budget", "Loyalty card deals"],
    ["Madame Coco", "https://www.madamecoco.com", ["home"], 7.3, "High", "Budget", "Trend-led homeware"],
    ["Getir", "https://getir.com", ["food"], 7.8, "Very High", "Average", "Grocery in minutes"],
  ],
};

/** Up to 10 local competitors: niche matches first, then general retailers. Null when no local list exists. */
export function localCompetitors(country: string | undefined, niche: Niche) {
  const list = country ? LOCAL_STORES[country] : undefined;
  if (!list) return null;
  const match = list.filter((s) => s[2].includes(niche));
  const rest = list.filter((s) => !s[2].includes(niche));
  return [...match, ...rest].slice(0, 10).map(([name, url, , score, traffic, price, strength]) => [name, url, score, traffic, price, strength] as const);
}
