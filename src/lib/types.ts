export type Field = {
  id: string;
  name: string;
  name_bn: string | null;
  color: string;
  description: string | null;
  sort: number;
};

export type Affiliation = "student" | "faculty" | "researcher" | "alumni" | "other";
export type Role = "member" | "reviewer" | "admin";

export type Profile = {
  id: string;
  full_name: string;
  affiliation: Affiliation;
  department: string | null;
  institution: string | null;
  division: string | null;
  district: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: Role;
  created_at: string;
};

export type ArticleStatus = "draft" | "pending" | "changes_requested" | "published" | "rejected";

export type ArticleCardData = {
  id: string;
  slug: string;
  title: string;
  dek: string | null;
  excerpt: string | null;
  cover_url: string | null;
  cover_alt: string | null;
  field_id: string;
  language: "en" | "bn";
  reading_minutes: number;
  like_count: number;
  view_count: number;
  published_at: string | null;
  featured: boolean;
  author: { id: string; full_name: string; affiliation: Affiliation; institution: string | null } | null;
  field: Pick<Field, "id" | "name" | "color"> | null;
};

export type Article = ArticleCardData & {
  content_html: string;
  content_json: unknown;
  tags: string[];
  status: ArticleStatus;
  review_note: string | null;
  author_id: string;
  submitted_at: string | null;
  updated_at: string;
};

export type EventItem = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body: string | null;
  category: string;
  starts_at: string | null;
  ends_at: string | null;
  location: string | null;
  cover_url: string | null;
  gallery: string[];
  source_url: string | null;
  reg_mode?: "off" | "members" | "anyone";
  reg_opens_at?: string | null;
  reg_closes_at?: string | null;
  reg_capacity?: number | null;
  reg_intro?: string | null;
  reg_fields?: import("./registration").RegField[];
  reg_payment?: boolean;
  reg_banner?: string | null;
};

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  team_group: string;
  department: string | null;
  session: string | null;
  photo_url: string | null;
  links: Record<string, string>;
  sort: number;
};

export const AFFILIATIONS: { value: Affiliation; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "faculty", label: "Faculty" },
  { value: "researcher", label: "Researcher" },
  { value: "alumni", label: "Alumni" },
  { value: "other", label: "Other" },
];

export const EVENT_CATEGORIES: Record<string, string> = {
  olympiad: "Olympiad",
  workshop: "Workshop",
  talk: "Talk",
  "school-program": "School program",
  hackathon: "Hackathon",
  observation: "Sky observation",
  competition: "Competition",
  "study-circle": "Study circle",
  festival: "Festival",
  other: "Event",
};
