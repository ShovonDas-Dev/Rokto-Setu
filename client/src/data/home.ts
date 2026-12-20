export type HeroWord = {
  text: string;
  accent?: boolean;
};

export const homeCopy = {
  kicker: "A volunteer network for Bangladesh",
  headline: [
    [
      { text: "Be the" },
      { text: "bridge", accent: true },
    ],
    [{ text: "between a donor" }],
    [{ text: "and a life." }],
  ] satisfies HeroWord[][],
  lede: "A little of your time can mean everything to someone. Find a nearby blood request, connect with care, and help keep hope moving.",
  primaryAction: {
    label: "Join as a donor",
    href: "/register",
  },
  secondaryAction: {
    label: "Search donors",
    href: "/search",
  },
  trust: {
    initials: ["N", "F", "S", "+"],
    title: "People helping people",
    subtitle: "Across all 64 districts",
  },
  imageAlt: "A volunteer supporting a donor at a blood donation clinic",
  imageCaption: {
    title: "One kind moment",
    subtitle: "can change everything",
  },
  location: {
    title: "Dhaka, Bangladesh",
    subtitle: "Connection starts nearby",
  },
  scrollCue: "Discover the difference",
} as const;

export const homeStats = [
  {
    id: "lives-supported",
    value: 12480,
    suffix: "+",
    label: "lives supported",
    icon: "heart",
  },
  {
    id: "community-donors",
    value: 3294,
    suffix: "+",
    label: "community donors",
    icon: "users",
  },
  {
    id: "districts-connected",
    value: 64,
    suffix: "",
    label: "districts connected",
    icon: "pin",
  },
] as const;

export const homeStatsNote =
  "Every number starts with one person saying yes.";

export const homeStepsCopy = {
  eyebrow: "A simple path to help",
  title: "Three steps. One life-changing connection.",
  lede: "When a request comes in, every clear next step brings a donor and a patient closer.",
} as const;

export const homeSteps = [
  {
    id: "find-a-request",
    icon: "pin",
    title: "Find a request",
    body: "Browse nearby requests or search by blood group and location.",
  },
  {
    id: "connect-directly",
    icon: "handshake",
    title: "Connect directly",
    body: "See the hospital, timing and contact details before you commit.",
  },
  {
    id: "show-up-for-life",
    icon: "check",
    title: "Show up for life",
    body: "Donate safely at the hospital and let a family know they are not alone.",
  },
] as const;

export const homeReasonsCopy = {
  eyebrow: "More than a donation",
  title: "Give someone the time they need.",
  lede: "Blood cannot be manufactured. Every safe donation is a generous act that helps hospitals care for their community.",
  action: {
    label: "See who needs help",
    href: "/donation-requests",
  },
} as const;

export const homeReasons = [
  {
    id: "one-donation-real-impact",
    icon: "heart",
    title: "One donation, real impact",
    body: "A single donation can support more than one patient through its components.",
  },
  {
    id: "healthier-community",
    icon: "users",
    title: "A healthier community",
    body: "Regular, voluntary donations help hospitals prepare for every emergency.",
  },
  {
    id: "safer-connection",
    icon: "shield",
    title: "A safer connection",
    body: "Clear requests and a trusted network help donors find people who need them.",
  },
] as const;

export const homeBloodGroupCopy = {
  eyebrow: "Blood group guide",
  title: "Every type has a place in the chain.",
  lede: "Compatibility depends on your blood type and the clinical team's assessment. Choose a group to explore the basics.",
  selectLabel: "Choose your blood group",
  disclaimer:
    "This guide is educational only. A clinician must confirm compatibility for every transfusion.",
  selectedLabel: "Selected blood type",
  receiveLabel: "Can receive from",
  donateLabel: "Can donate to",
} as const;

export const homeBloodGroups = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const homeTestimonialsCopy = {
  eyebrow: "Stories that stay with us",
} as const;

export const homeTestimonials = [
  {
    id: "nabila-akter",
    quote:
      "We found an O-negative donor in less than an hour. That kindness gave our family hope when we needed it most.",
    name: "Nabila Akter",
    location: "Dhaka, Bangladesh",
  },
  {
    id: "arman-hossain",
    quote:
      "The request had everything I needed, from the hospital to the right time. Donating felt simple and human.",
    name: "Arman Hossain",
    location: "Chattogram, Bangladesh",
  },
  {
    id: "sadia-rahman",
    quote:
      "I have donated three times through RoktoSetu. It is a small commitment that can mean everything to someone.",
    name: "Sadia Rahman",
    location: "Sylhet, Bangladesh",
  },
] as const;

export const homeFaqCopy = {
  eyebrow: "Good to know",
  title: "Questions, answered with care.",
  lede: "Still unsure? Our team is always happy to help you find the right next step.",
} as const;

export const homeFaqItems = [
  {
    id: "who-can-donate",
    question: "Who can donate blood in Bangladesh?",
    answer:
      "In general, healthy adults aged 18-60 who meet weight and health requirements may be eligible. A qualified clinician at the donation centre will confirm your suitability.",
  },
  {
    id: "how-often",
    question: "How often can I donate?",
    answer:
      "Donation intervals vary by type of donation and individual health. Follow the advice of the blood bank or clinician who screens you.",
  },
  {
    id: "not-a-hospital",
    question: "Is RoktoSetu a hospital or blood bank?",
    answer:
      "No. RoktoSetu helps people connect with potential volunteer donors. Donations are arranged and completed through qualified hospitals and blood banks.",
  },
  {
    id: "emergency",
    question: "What should I do for an emergency?",
    answer:
      "For immediate medical care, contact the hospital directly or local emergency services. Use this platform to reach potential donors, but do not delay care.",
  },
] as const;

export const homeBloodCompatibility = {
  "A+": { receive: ["A+", "A-", "O+", "O-"], donate: ["A+", "AB+"] },
  "A-": { receive: ["A-", "O-"], donate: ["A+", "A-", "AB+", "AB-"] },
  "B+": { receive: ["B+", "B-", "O+", "O-"], donate: ["B+", "AB+"] },
  "B-": { receive: ["B-", "O-"], donate: ["B+", "B-", "AB+", "AB-"] },
  "AB+": { receive: homeBloodGroups, donate: ["AB+"] },
  "AB-": { receive: ["A-", "B-", "AB-", "O-"], donate: ["AB+", "AB-"] },
  "O+": { receive: ["O+", "O-"], donate: ["O+", "A+", "B+", "AB+"] },
  "O-": { receive: ["O-"], donate: ["A+", "B+", "AB+", "O+"] },
} as const;
export const homeContactCopy = {
  eyebrow: "We are here for you",
  title: "Let's keep the connection human.",
  description:
    "Questions about a request, donation or partnership? Send us a note and our team will get back to you.",
} as const;

export const homeContactDetails = [
  {
    id: "phone",
    label: "Call our care team",
    value: "+880 9612-345678",
    href: "tel:+8809612345678",
    icon: "phone",
  },
  {
    id: "email",
    label: "Email us",
    value: "hello@roktosetu.org",
    href: "mailto:hello@roktosetu.org",
    icon: "mail",
  },
  {
    id: "visit",
    label: "Visit us",
    value: "Road 8, Dhanmondi, Dhaka 1205, Bangladesh",
    icon: "pin",
  },
] as const;

export const homeContactFormCopy = {
  nameLabel: "Your name",
  namePlaceholder: "e.g. Amina Rahman",
  emailLabel: "Email address",
  emailPlaceholder: "you@example.com",
  messageLabel: "How can we help?",
  messagePlaceholder: "Share a little about what you need.",
  submitLabel: "Send message",
  note: "We'll only use your details to respond to your message.",
  success: "Thanks for reaching out. Our care team will get back to you soon.",
} as const;
