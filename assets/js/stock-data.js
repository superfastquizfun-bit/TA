/* ============================================================
   WEEKLY STOCK DATA — update this file at least once a week.
   HOW TO UPDATE:
     1. Edit items below (name, generic, maker, mrp,
        category, rx, status).
     2. Update STOCK_LAST_UPDATED (shown on Home + Stock page).
     3. Save & redeploy. That's it.
   status: "in" (In Stock) | "low" (Low Stock) | "out" (Out of Stock)
   category: General & OTC | Prescription | Ayurveda | Baby Care |
             Devices | Personal Care
   rx: true → shown with an "Rx" prescription-only badge
   NOTE: Indicative list for Vrindavan Enclave Medical Store,
         Bareilly. Confirm availability on call / WhatsApp.
   ============================================================ */

const STOCK_LAST_UPDATED = "15 Dec 2026";

const STOCK_ITEMS = [
  { name: "Dolo 650",        generic: "Paracetamol 650 mg",        maker: "Micro Labs",      mrp: 30.50,  category: "General & OTC",   rx: false, status: "in"  },
  { name: "Crocin Advance",  generic: "Paracetamol 500 mg",        maker: "GSK",             mrp: 30.00,  category: "General & OTC",   rx: false, status: "in"  },
  { name: "Combiflam",       generic: "Ibuprofen + Paracetamol",   maker: "Sanofi",          mrp: 44.50,  category: "General & OTC",   rx: false, status: "in"  },
  { name: "Cetzine",         generic: "Cetirizine 10 mg",          maker: "Dr. Reddy's",     mrp: 29.66,  category: "General & OTC",   rx: false, status: "in"  },
  { name: "Gelusil MPS",     generic: "Antacid + Simethicone",     maker: "Pfizer",          mrp: 55.00,  category: "General & OTC",   rx: false, status: "low" },
  { name: "Electral ORS",    generic: "Oral Rehydration Salts",    maker: "FDC",             mrp: 22.00,  category: "General & OTC",   rx: false, status: "in"  },
  { name: "Zincovit",        generic: "Multivitamin + Zinc",       maker: "Apex Labs",       mrp: 105.00, category: "General & OTC",   rx: false, status: "in"  },
  { name: "Shelcal 500",     generic: "Calcium + Vitamin D3",      maker: "Torrent",         mrp: 128.00, category: "General & OTC",   rx: false, status: "in"  },
  { name: "Calcirol Drops",  generic: "Cholecalciferol 60K",       maker: "Cadila",          mrp: 42.00,  category: "General & OTC",   rx: false, status: "in"  },
  { name: "Azithral 500",    generic: "Azithromycin 500 mg",       maker: "Alembic",         mrp: 120.00, category: "Prescription",    rx: true,  status: "in"  },
  { name: "Augmentin 625",   generic: "Amoxicillin + Clavulanic",  maker: "GSK",             mrp: 223.50, category: "Prescription",    rx: true,  status: "low" },
  { name: "Pan 40",          generic: "Pantoprazole 40 mg",        maker: "Alkem",           mrp: 168.00, category: "Prescription",    rx: true,  status: "in"  },
  { name: "Benadryl Syrup",  generic: "Diphenhydramine Expectorant", maker: "Johnson & Johnson", mrp: 135.00, category: "Prescription", rx: true,  status: "in"  },
  { name: "Emeset 4",        generic: "Ondansetron 4 mg",          maker: "Alkem",           mrp: 48.00,  category: "Prescription",    rx: true,  status: "out" },
  { name: "Liv.52 DS",       generic: "Hepatoprotective (Ayurveda)", maker: "Himalaya",       mrp: 190.00, category: "Ayurveda",        rx: false, status: "in"  },
  { name: "Ashwagandha",     generic: "Withania somnifera 500 mg", maker: "Himalaya",        mrp: 140.00, category: "Ayurveda",        rx: false, status: "in"  },
  { name: "Chyawanprash",    generic: "Ayurvedic health supplement", maker: "Dabur",          mrp: 265.00, category: "Ayurveda",        rx: false, status: "in"  },
  { name: "Himalaya Baby Wash", generic: "Gentle Baby Cleanser",   maker: "Himalaya",        mrp: 165.00, category: "Baby Care",       rx: false, status: "in"  },
  { name: "Diapers Small",   generic: "Baby Diapers, pack of 42",  maker: "P&G",             mrp: 399.00, category: "Baby Care",       rx: false, status: "low" },
  { name: "Dettol Antiseptic", generic: "Chloroxylenol 4.8%",      maker: "Reckitt",         mrp: 50.00,  category: "Personal Care",   rx: false, status: "in"  },
  { name: "Volini Gel",      generic: "Diclofenac Topical Gel",    maker: "Sun Pharma",      mrp: 155.00, category: "Personal Care",   rx: false, status: "in"  },
  { name: "Omron HEM-7124",  generic: "Digital BP Monitor",        maker: "Omron",           mrp: 1799.00, category: "Devices",        rx: false, status: "in"  },
  { name: "Pulse Oximeter",  generic: "Fingertip SpO2 Monitor",    maker: "Dr. Morepen",     mrp: 1499.00, category: "Devices",        rx: false, status: "out" }
];
