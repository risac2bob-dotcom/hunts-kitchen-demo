/* Kitchen Remodel Instant Budget Calculator
   Clone this file for a new showroom. The other three files can stay as they are.

   Formula (edit the numbers, not the math in script.js):
     low  = sqft × (scope.rateLow  + cabinetry.addLow)  + selected add-on lows
     high = sqft × (scope.rateHigh + cabinetry.addHigh) + selected add-on highs
   The result is rounded to pricing.roundTo.

   HOW TO SWAP IN A CLIENT'S REAL PHOTOS:
   Replace any "image" URL below with their photo URL or a local file like "photos/kitchen-1.jpg".
*/

window.SHOWROOM_CONFIG = {
  company: {
    name: "Hunt's Kitchen & Design",
    location: "Scottsdale, AZ",
    owners: "Jeff & Josh",
    banner:
      "Interactive Concept Preview — Sample Scottsdale Pricing (Customizable to Your Exact Rates & Portfolio Photos)",
    lede: "Five quiet steps to a kitchen ballpark. The range appears right on screen — no account and no phone wall.",
    footerNote: "Sample pricing for planning conversations. A showroom visit confirms the number."
  },

  /* Navy is the button and header color (white type sits on it). Gold is the accent. */
  theme: {
    navy: "#162636",
    gold: "#C59B43"
  },

  locale: "en-US",
  currency: "USD",

  web3forms: {
    accessKey: "ef71c33d-598a-4211-aa91-96a361d06bd6",
    endpoint: "https://api.web3forms.com/submit"
  },

  disclaimer:
    "(Pricing varies according to personal customization, final material selections, and on-site measurements)",

  lead: {
    heading: "Happy with this ballpark?",
    /* {owners} is replaced with company.owners */
    body: "Send your exact specs to {owners} for a free showroom consultation — zero spam calls.",
    submitLabel: "Send to the showroom",
    sendingLabel: "Sending…",
    successHeading: "Received at the showroom.",
    successBody:
      "{owners} have your selections and this ballpark. You'll hear back by email — no spam calls.",
    errorFallback: "Something stopped the send. Your estimate is still here — try once more."
  },

  steps: [
    {
      id: "scope",
      short: "Scope",
      title: "Project Scope",
      copy: "Choose the level of work. Preview real examples below — you will see a ballpark before we ask for anything personal."
    },
    {
      id: "size",
      short: "Size",
      title: "Kitchen Size",
      copy: "Set the footprint in square feet, or start from a preset and fine-tune."
    },
    {
      id: "cabinetry",
      short: "Finishes",
      title: "Cabinetry & Countertops",
      copy: "Compare finish styles below. Cabinetry and stone move the budget more than anything else."
    },
    {
      id: "layout",
      short: "Layout",
      title: "Layout & Appliances",
      copy: "Select any that apply. Keeping your current layout automatically excludes structural relocations."
    },
    {
      id: "estimate",
      short: "Estimate",
      title: "Your Ballpark",
      copy: "A planning range built from your selections. Hover or tap any segment below to inspect the cost split."
    }
  ],

  pricing: {
    roundTo: 500,
    weekSingular: "Week",
    weekPlural: "Weeks",
    /* Points moved into Contingency/Layout when a structural or relocation add-on is selected. */
    layoutShiftPercent: 8,

    size: {
      min: 80,
      max: 450,
      step: 5,
      defaultSqft: 180,
      unit: "sq ft",
      presets: [
        { id: "compact", label: "Compact", sqft: 110, hint: "Galley & apartments" },
        { id: "medium", label: "Medium", sqft: 180, hint: "Most Scottsdale homes" },
        { id: "spacious", label: "Spacious / Open Concept", sqft: 280, hint: "Great rooms & islands" }
      ]
    },

    /* rateLow / rateHigh are realistic Scottsdale dollars per sq ft before cabinetry upgrade. */
    scopes: [
      {
        id: "cosmetic",
        title: "Cosmetic Refresh",
        tag: "Light Update",
        detail:
          "Refinished or refaced cabinetry, updated surfaces, lighting, and hardware — the layout stays.",
        icon: "spark",
        image:
          "https://images.pexels.com/photos/6980705/pexels-photo-6980705.jpeg?auto=compress&cs=tinysrgb&w=800",
        imageCaption: "Example: Clean refreshed white cabinetry, updated hardware, existing footprint.",
        rateLow: 95,
        rateHigh: 135,
        weeksLow: 2,
        weeksHigh: 4
      },
      {
        id: "standard",
        title: "Standard Full Remodel",
        tag: "Most Popular",
        detail:
          "New cabinetry, counters, and appliances with a tailored finish level for everyday luxury.",
        icon: "cabinets",
        image:
          "https://images.pexels.com/photos/7045350/pexels-photo-7045350.jpeg?auto=compress&cs=tinysrgb&w=800",
        imageCaption: "Example: Full tear-out with new wood/matte cabinetry, island, and modern fixtures.",
        rateLow: 195,
        rateHigh: 265,
        weeksLow: 5,
        weeksHigh: 7
      },
      {
        id: "luxury",
        title: "Custom Luxury Transformation",
        tag: "Showroom Tier",
        detail:
          "Fully designed millwork, natural stone, and a composed layout built around how you entertain.",
        icon: "diamond",
        image:
          "https://images.pexels.com/photos/8031965/pexels-photo-8031965.jpeg?auto=compress&cs=tinysrgb&w=800",
        imageCaption: "Example: Bespoke showroom kitchen with statement marble island and custom millwork.",
        rateLow: 360,
        rateHigh: 520,
        weeksLow: 10,
        weeksHigh: 16
      }
    ],

    /* addLow / addHigh are extra dollars per square foot on top of the scope rate. */
    cabinetry: [
      {
        id: "stock",
        title: "Stock / Quartz",
        tag: "Smart Value",
        detail:
          "Clean, ready-made cabinetry paired with reliable quartz. The sharpest path to a finished kitchen.",
        icon: "stock",
        image:
          "https://images.pexels.com/photos/3718434/pexels-photo-3718434.jpeg?auto=compress&cs=tinysrgb&w=800",
        imageCaption: "Example: Bright stock white cabinetry paired with durable white quartz counters.",
        addLow: 0,
        addHigh: 0
      },
      {
        id: "semi",
        title: "Semi-Custom / Premium Quartz",
        tag: "Tailored Fit",
        detail:
          "Modified box construction, a wider finish library, and a quieter, more substantial quartz.",
        icon: "semi",
        image:
          "https://images.pexels.com/photos/6436766/pexels-photo-6436766.jpeg?auto=compress&cs=tinysrgb&w=800",
        imageCaption: "Example: Semi-custom wood tones, architectural backsplash, and premium quartz.",
        addLow: 48,
        addHigh: 72
      },
      {
        id: "custom",
        title: "Custom Showroom Wood / Natural Stone",
        tag: "Bespoke Craft",
        detail:
          "Built-to-fit wood, furniture details, and marble, quartzite, or comparable natural stone.",
        icon: "custom",
        image:
          "https://images.pexels.com/photos/11295863/pexels-photo-11295863.jpeg?auto=compress&cs=tinysrgb&w=800",
        imageCaption: "Example: Hand-finished showroom millwork with natural veined marble surfaces.",
        addLow: 130,
        addHigh: 200
      }
    ],

    /*
      Add-on allowances are flat dollar ranges.
      exclusiveWith lists add-on ids that automatically switch OFF when this one is turned ON.
    */
    addons: [
      {
        id: "keep",
        title: "Keep Current Layout",
        detail: "Work within today's footprint. No walls moved, no plumbing or electrical relocated.",
        icon: "layout",
        low: 0,
        high: 0,
        weeksLow: 0,
        weeksHigh: 0,
        shiftsBreakdown: false,
        exclusiveWith: ["wall", "plumbing"]
      },
      {
        id: "wall",
        title: "Remove Wall / Island Addition",
        detail: "Open the kitchen or add a seating island, with an allowance for structure.",
        icon: "wall",
        low: 7500,
        high: 16000,
        weeksLow: 1,
        weeksHigh: 2,
        shiftsBreakdown: true,
        exclusiveWith: ["keep"],
        scopeScale: { cosmetic: 0.8, standard: 1, luxury: 1.35 }
      },
      {
        id: "plumbing",
        title: "Plumbing or Electrical Relocation",
        detail: "Move a sink, a cooktop circuit, or both. An allowance, not a whole-house rewire.",
        icon: "plumbing",
        low: 3500,
        high: 8000,
        weeksLow: 0,
        weeksHigh: 1,
        shiftsBreakdown: true,
        exclusiveWith: ["keep"],
        scopeScale: { cosmetic: 0.85, standard: 1, luxury: 1.25 }
      },
      {
        id: "appliances",
        title: "Upgrade to Built-In Appliances",
        detail: "Panel-ready or built-in cooking, refrigeration, and ventilation.",
        icon: "appliances",
        low: 6000,
        high: 14000,
        weeksLow: 0,
        weeksHigh: 1,
        shiftsBreakdown: false,
        scopeScale: { cosmetic: 0.6, standard: 1, luxury: 1.7 }
      }
    ],

    /* Percents for each cabinetry id. Each set must add up to 100. */
    breakdown: {
      stock: [
        { id: "cabinetry", label: "Cabinetry", percent: 32 },
        { id: "surfaces", label: "Countertops & Surfaces", percent: 26 },
        { id: "labor", label: "Labor & Installation", percent: 28 },
        { id: "contingency", label: "Contingency/Layout", percent: 14 }
      ],
      semi: [
        { id: "cabinetry", label: "Cabinetry", percent: 40 },
        { id: "surfaces", label: "Countertops & Surfaces", percent: 20 },
        { id: "labor", label: "Labor & Installation", percent: 28 },
        { id: "contingency", label: "Contingency/Layout", percent: 12 }
      ],
      custom: [
        { id: "cabinetry", label: "Cabinetry", percent: 46 },
        { id: "surfaces", label: "Countertops & Surfaces", percent: 22 },
        { id: "labor", label: "Labor & Installation", percent: 20 },
        { id: "contingency", label: "Contingency/Layout", percent: 12 }
      ]
    }
  }
};