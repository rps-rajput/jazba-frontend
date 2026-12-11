// All marketing copy lives here so it can be edited (or translated) without touching components.

export const CONTACT = {
  whatsappDisplay: "+91 97852 36615",
  whatsappUrl:
    "https://wa.me/919785236615?text=" +
    encodeURIComponent("Hi, I'd like to book a JAZBA demo for my gym."),
  email: "support@ruviq.com",
  demoMailto:
    "mailto:support@ruviq.com?subject=" +
    encodeURIComponent("JAZBA demo request") +
    "&body=" +
    encodeURIComponent("Gym name:\nCity:\nApprox. active members:\nBest time to call:\n"),
};

export const PRICING = {
  basePrice: 499,
  includedMembers: 100,
  perExtraMember: 20,
};

export function monthlyPrice(activeMembers: number): number {
  const extra = Math.max(0, activeMembers - PRICING.includedMembers);
  return PRICING.basePrice + extra * PRICING.perExtraMember;
}

export const NAV = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#why-jazba", label: "Why JAZBA" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export const HERO = {
  eyebrow: "Gym management for independent gyms",
  title: "Run your gym,",
  titleAccent: "not your diary.",
  subtitle:
    "JAZBA helps you track members, fees, dues, attendance and expenses — right from your phone. No paper registers. No end-of-month confusion.",
  trust: [
    "Built for independent gyms",
    "Your currency & time zone",
    "Works on any phone",
    "Your data stays private",
  ],
};

export const PROBLEMS = [
  {
    title: "Whose fee is pending?",
    text: "Dues get lost between register pages, and awkward follow-ups never happen.",
  },
  {
    title: "Silent expiries",
    text: "Memberships end, nobody calls, and the member quietly stops coming.",
  },
  {
    title: "Cash, UPI, part payments",
    text: "Hard to know what you actually collected versus what is still owed.",
  },
  {
    title: "Paper attendance",
    text: "Slow at the entrance, skipped at peak hours, impossible to search later.",
  },
  {
    title: "Unknown monthly picture",
    text: "Rent, salaries, bills and supplement sales — but no clear view of earnings.",
  },
];

export type FeatureIcon = "members" | "fees" | "whatsapp" | "qr" | "money" | "dashboard";

export const FEATURES: { icon: FeatureIcon; title: string; points: string[] }[] = [
  {
    icon: "members",
    title: "Members & memberships",
    points: [
      "Register a member in 2–3 minutes with an auto-generated Member ID",
      "Monthly, quarterly, half-yearly, annual or custom plans",
      "Optional joining fee and discounts",
      "Renewals and upgrades keep full history",
      "Filter active, expiring, expired, pending and new members",
    ],
  },
  {
    icon: "fees",
    title: "Fees, dues & receipts",
    points: [
      "Record full, partial or zero payment — collect the rest later",
      "Cash, UPI, card and bank transfer",
      "Pending-fees list: who owes how much",
      "Instant digital receipt for every payment",
      "Corrections by audited reversal — history is never lost",
    ],
  },
  {
    icon: "whatsapp",
    title: "One-tap WhatsApp reminders",
    points: [
      "Ready-made messages for pending fees, expiry and renewal",
      "Payment confirmation messages",
      "Editable message templates",
      "Sends from your own WhatsApp — no extra API cost",
    ],
  },
  {
    icon: "qr",
    title: "QR attendance",
    points: [
      "One QR poster at your entrance",
      "Members scan with their phone camera and enter their Member ID",
      "No member app or login needed",
      "Blocks expired members and duplicate check-ins",
      "Manual punch and attendance reports",
    ],
  },
  {
    icon: "money",
    title: "Expenses, stock & money reports",
    points: [
      "Rent, electricity, salaries and custom expense categories",
      "Attach bill photos to expenses",
      "Sell supplements & merchandise with stock tracking",
      "Membership refunds tracked separately",
      "Cash Flow, Earnings and Inventory Value reports",
    ],
  },
  {
    icon: "dashboard",
    title: "Owner dashboard & staff control",
    points: [
      "Active members, new joins, expiring in 7 days at a glance",
      "Pending fees, this month's collection and expenses",
      "Today's attendance — every number clickable",
      "Invite staff and choose exactly what they can see and do",
      "Every important action is logged",
    ],
  },
];

export const STEPS = [
  {
    title: "Book a demo",
    text: "WhatsApp or email us. We set up your gym account and start your free trial.",
  },
  { title: "Add your plans", text: "Enter your membership plans and prices once." },
  { title: "Add members", text: "Enroll members and record what they have paid." },
  { title: "Print your QR", text: "Stick it at the entrance — attendance starts the same day." },
];

export const BENEFITS = [
  {
    title: "Collect fees on time",
    text: "Pending-fee list plus one-tap reminders mean fewer forgotten dues.",
  },
  {
    title: "Win more renewals",
    text: "See who expires in the next 7 days and message them before they leave.",
  },
  {
    title: "Know your real numbers",
    text: "Money collected vs money owed, expenses and earnings — every month.",
  },
  { title: "Save hours every week", text: "No register, no Excel, no end-of-month calculations." },
  {
    title: "Stop leakage",
    text: "Every payment has a receipt and an audit trail. Staff see only what you allow.",
  },
  {
    title: "Look professional",
    text: "Digital receipts and WhatsApp messages build member trust.",
  },
];

export const TRUST = [
  {
    title: "Private by design",
    text: "Each gym's data is fully isolated. Only you and the staff you invite can see it.",
  },
  { title: "Secure login", text: "Industry-standard authentication and encrypted connections." },
  {
    title: "Never deleted",
    text: "Your gym, member and payment history is kept even if your trial or plan ends.",
  },
  {
    title: "Private uploads",
    text: "Bill and receipt photos are stored privately, not on public links.",
  },
];

export const FAQ = [
  {
    q: "How do I get started?",
    a: "Book a demo on WhatsApp or by email. Our team creates your gym account and starts your free trial.",
  },
  {
    q: "How much does it cost?",
    a: "₹499 per month for up to 100 active members. Above 100, it's ₹20 per additional active member per month.",
  },
  {
    q: "Do my members need to install an app?",
    a: "No. Members scan your gym's QR code with their phone camera and enter their Member ID.",
  },
  {
    q: "Does it send WhatsApp messages automatically?",
    a: "JAZBA opens WhatsApp on your phone with the message ready — you just tap send.",
  },
  {
    q: "Can I collect payments online through JAZBA?",
    a: "Not yet. You record the cash, UPI, card or bank payments you receive, and JAZBA tracks dues and receipts.",
  },
  {
    q: "Can my staff use it?",
    a: "Yes. Invite a staff member and choose exactly what they can view and do.",
  },
  { q: "Does it work on my phone?", a: "Yes. JAZBA works in any modern phone or laptop browser." },
  {
    q: "Is this accounting or GST software?",
    a: "No. It shows cash flow and earnings to help you run the gym — it is not tax-filing software.",
  },
  {
    q: "Do you support multiple branches?",
    a: "JAZBA is currently built for single-location gyms.",
  },
  {
    q: "What happens after the free trial?",
    a: "Continue on the paid plan. Your data is never deleted.",
  },
];
