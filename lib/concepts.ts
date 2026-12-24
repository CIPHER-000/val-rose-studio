export type Concept = {
  slug: string;
  /** Brand the concept was produced for. */
  brand: string;
  /** Campaign / concept name. */
  title: string;
  /** Discipline label, shown as the eyebrow. */
  category: string;
  /** One line of context, kept factual. */
  blurb: string;
  /** Campaign frame used as the card image. */
  image: {
    src: string;
    srcSet: string;
    sizes: string;
    width: number;
    height: number;
    alt: string;
  };
  /** Every page of the concept, rendered for the on-site gallery. */
  pages: string[];
  /** The finished document, offered as a download rather than the primary link. */
  pdf: string;
};

const SIZES = "(min-width: 1024px) 30vw, (min-width: 768px) 44vw, 88vw";

const pageSet = (slug: string, count: number) =>
  Array.from({ length: count }, (_, i) => `/concepts/${slug}/p${String(i + 1).padStart(2, "0")}.webp`);

export const concepts: Concept[] = [
  {
    slug: "mars",
    brand: "MARS Cosmetics",
    title: "Queen of Mattes",
    category: "Colour & lip",
    blurb: "A colour-led concept for a liquid lipstick launch, built on one red.",
    image: {
      src: "/concepts/mars-900.webp",
      srcSet: "/concepts/mars-900.webp 900w, /concepts/mars-1190.webp 1190w",
      sizes: SIZES,
      width: 1190,
      height: 1322,
      alt: "MARS Cosmetics concept frame: red lip and matching red backdrop",
    },
    pages: pageSet("mars", 7),
    pdf: "/concepts/mars.pdf",
  },
  {
    slug: "qrxlabs",
    brand: "QRxLabs",
    title: "Retinol, in daylight",
    category: "Skincare",
    blurb: "A sunlit skincare concept for the Retinol Serum, shot poolside rather than on a shelf.",
    image: {
      src: "/concepts/qrxlabs-900.webp",
      srcSet: "/concepts/qrxlabs-900.webp 900w, /concepts/qrxlabs-1086.webp 1086w",
      sizes: SIZES,
      width: 1086,
      height: 1448,
      alt: "QRxLabs concept frame: serum held above a striped beach towel",
    },
    pages: pageSet("qrxlabs", 5),
    pdf: "/concepts/qrxlabs.pdf",
  },
  {
    slug: "bluetyga",
    brand: "Bluetyga",
    title: "Studio & lifestyle",
    category: "Activewear",
    blurb: "Studio and lifestyle imagery for a seamless navy activewear range, in one visual register.",
    image: {
      src: "/concepts/bluetyga-900.webp",
      srcSet: "/concepts/bluetyga-900.webp 900w, /concepts/bluetyga-1086.webp 1086w",
      sizes: SIZES,
      width: 1086,
      height: 1448,
      alt: "Bluetyga concept frame: navy zip jacket photographed in studio light",
    },
    pages: pageSet("bluetyga", 10),
    pdf: "/concepts/bluetyga.pdf",
  },
  {
    slug: "bronze",
    brand: "BRONZ\u00c9",
    title: "The Golden Hour Campaign",
    category: "Tanning & beauty",
    blurb: "A four-chapter concept for the Self-Tanning Butter: studio, coast, pool and one graphic frame.",
    image: {
      src: "/concepts/bronze-900.webp",
      srcSet: "/concepts/bronze-900.webp 900w, /concepts/bronze-1200.webp 1200w",
      sizes: SIZES,
      width: 1200,
      height: 800,
      alt: "BRONZ\u00c9 concept frame: portrait against an orange studio wall",
    },
    pages: pageSet("bronze", 7),
    pdf: "/concepts/bronze.pdf",
  },
  {
    slug: "krepubliq",
    brand: "K Republiq",
    title: "Like Glass",
    category: "K-beauty",
    blurb: "A glass-skin concept for the Glass Skin range, written against the brand's UGC and B-roll brief.",
    image: {
      src: "/concepts/krepubliq-900.webp",
      srcSet: "/concepts/krepubliq-900.webp 900w, /concepts/krepubliq-1009.webp 1009w",
      sizes: SIZES,
      width: 1009,
      height: 1558,
      alt: "K Republiq concept frame: Glass Skin Finishing Glaze held against a pink backdrop",
    },
    pages: pageSet("krepubliq", 7),
    pdf: "/concepts/krepubliq.pdf",
  },
];
