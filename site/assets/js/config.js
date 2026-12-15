/* ==========================================================================
   PERC ONE - Site configuration
   This is the ONLY file the site owner needs to edit after deploying.
   ========================================================================== */
window.PERC_CONFIG = {
  // 1. Paste the Apps Script Web App URL here (ends in /exec). See SETUP.md step 4.
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzAJKRTyUjMhm8jniaRL5FUyNJd0vdCQqigpujJNo2_kSSZIlIfscg8voDEn6pjTQsBtA/exec",

  // Staff lead desk web app URL (the second, "User accessing" deployment). perc-one.com/team opens this.
  ADMIN_URL: "https://script.google.com/a/macros/perc-one.com/s/AKfycbyPM3d2sIAkmT4dQrIseT9CoJYozSHShdI6sZFF1RlnQUbjjquBnMg-nt_iLK4qSkJi2Q/exec",

  // AI concierge chat bubble. Needs the Apps Script URL above and ANTHROPIC_API_KEY in the script settings (see SETUP.md).
  CONCIERGE_ENABLED: false,

  // Leave false. Only the Claude preview copy sets this to true.
  PREVIEW_MODE: false,

  // 2. Public site URL (no trailing slash). Used for canonical links and emails.
  SITE_URL: "https://perc-one.com",

  // 3. Public contact details shown on the Contact page and footer.
  //    Leave blank to hide a line. Do not invent details.
  CONTACT: {
    email: "",
    phone: "",
    whatsapp: "",
    address: "Ibiza, Spain",
    instagram: "",
    linkedin: ""
  },

  // 4. Analytics (optional). Only loads after the visitor accepts analytics cookies.
  //    GA4 Measurement ID looks like G-XXXXXXXXXX. Leave blank to disable.
  GA4_ID: "",

  // 5. Enquiry flow settings
  ENQUIRY: {
    // Show "Private jet or charter" option in the flights step
    allowPrivateJet: true,
    // Default arrival airport
    arrivalAirport: "Ibiza (IBZ)"
  }
};
