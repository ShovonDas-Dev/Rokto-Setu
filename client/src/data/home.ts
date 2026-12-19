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
