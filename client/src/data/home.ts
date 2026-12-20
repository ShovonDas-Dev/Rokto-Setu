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
