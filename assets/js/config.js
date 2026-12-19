/* ============================================================
   Vrindavan Enclave Medical Store — runtime configuration
   Website owned & maintained by DKSFQ Tech.
   ============================================================ */

window.STORE_CONFIG = {
  // Opening hours (used by the live "Open now" chip) — Asia/Kolkata
  hours: {
    openH: 8,    // 8:00 AM
    closeH: 23,  // 11:00 PM
    openLabel: "8:00 AM",
    closeLabel: "11:00 PM",
    pharmacistDuty: "9:00 AM – 9:00 PM"
  },

  // Canonical site URL (QR, sitemap, OG)
  siteUrl: "https://vrindavan-enclave.medical-store.superfastquiz.in",

  // Live production site (owned & maintained by DKSFQ Tech)
  demo: false,
  owner: "DKSFQ Tech",

  // Contact
  phone: {
    display: "+91 88658 50476",
    tel: "+918865850476",
    whatsapp: "918865850476",
    waText: "Hello%20Vrindavan%20Enclave%20Medical%20Store"
  },

  // Licensed premises
  address: {
    line1: "Vrindavan Enclave",
    line2: "Bareilly, Uttar Pradesh – 243003",
    city: "Bareilly",
    state: "Uttar Pradesh",
    pin: "243003",
    mapsQuery: "Vrindavan+Enclave%2C+Bareilly%2C+Uttar+Pradesh+243003"
  },

  // People
  licenceHolder: "Saurabh Kumar",
  licenceHolderRole: "Proprietor & Licence Holder",
  pharmacist: "Saurabh Kumar",
  pharmacistRole: "Registered Pharmacist",

  // Enquiry forms (Home + Contact) → responses in the Google Form
  gform: {
    action: "https://docs.google.com/forms/d/e/1FAIpQLSentzRBEUYgMyNRjMtmP5JsJGpGDKygkCNAXrakr-LK9gplCg/formResponse",
    entry: {
      name: "entry.367399582",
      phone: "entry.125082039",
      email: "entry.120305545",
      subject: "entry.1888398707",
      message: "entry.505342846",
      consent: "entry.1336866697"
    },
    consentValue: "You allowed to share above filled details with medical store, These will be proceed medical store own terms."
  }
};
