import type {
  ArchiveCategory,
  ConfirmationDegree,
  EpistemicLevel,
  InitiativeKind,
  InitiativeSections,
  InitiativeStatus,
  MediaOrigin,
  Territory,
} from "@/domain/types";
import type { ProjectPillar, ShowcaseTag } from "@/types/project";

export type UserRole = "admin" | "member";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type MemberSubmissionType = "project_registration" | "front_interest";

export type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type HistoryChapterRow = {
  number: number;
  code: string;
  anchor_id: string;
  title: string;
  period_label: string;
  timeline_mark: string;
  summary: string;
  narrative: string[];
  epistemic: EpistemicLevel;
  epistemic_note: string | null;
  published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type InitiativeRow = {
  slug: string;
  title: string;
  eyebrow: string;
  kind: InitiativeKind;
  pillar: ProjectPillar;
  showcase: ShowcaseTag | null;
  territory: Territory;
  year_label: string;
  status: InitiativeStatus;
  epistemic: EpistemicLevel;
  epistemic_note: string | null;
  featured_on_home: boolean;
  home_order: number | null;
  external_href: string | null;
  stack: string | null;
  summary: string;
  cover_media_id: string | null;
  sections: InitiativeSections;
  approval_status: ApprovalStatus;
  is_public: boolean;
  submitted_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export type ArchiveItemRow = {
  id: string;
  title: string;
  project_slug: string;
  event_group_id: string;
  event_group_label: string;
  year: number | null;
  year_display: string;
  territory: Territory;
  category: ArchiveCategory;
  caption: string;
  context_note: string | null;
  epistemic: EpistemicLevel;
  historical_record: boolean;
  chapter_number: number | null;
  aspect_hint: "portrait" | "landscape" | "square" | "wide";
  media: MediaOrigin;
  usage_authorized: boolean;
  authorization_note: string | null;
  provenance: string | null;
  confirmation_degree: ConfirmationDegree;
  exif_stripped: boolean;
  sensitive_content_checked: boolean;
  storage_bucket: string | null;
  storage_path: string | null;
  file_mime_type: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export type ChapterInitiativeRow = {
  chapter_number: number;
  initiative_slug: string;
  sort_order: number;
};

export type ChapterArchiveItemRow = {
  chapter_number: number;
  archive_id: string;
  sort_order: number;
};

export type InitiativeRelationRow = {
  source_slug: string;
  related_slug: string;
  sort_order: number;
};

export type ArchiveInitiativeLinkRow = {
  archive_id: string;
  initiative_slug: string;
};

export type InitiativeSubmissionRow = {
  id: string;
  user_id: string;
  proposed_slug: string;
  title: string;
  eyebrow: string;
  kind: InitiativeKind;
  pillar: ProjectPillar;
  territory: Territory;
  year_label: string;
  proposed_status: InitiativeStatus;
  external_href: string | null;
  stack: string | null;
  summary: string;
  sections: InitiativeSections;
  epistemic: EpistemicLevel;
  epistemic_note: string | null;
  status: ApprovalStatus;
  admin_notes: string | null;
  approved_initiative_slug: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MemberRegistrationRow = {
  id: string;
  user_id: string;
  submission_type: MemberSubmissionType;
  target_initiative_slug: string | null;
  target_pillar: ProjectPillar | null;
  full_name: string;
  contact_email: string;
  contact_phone: string | null;
  territory: string | null;
  motivation: string;
  availability: string | null;
  privacy_consent: boolean;
  status: ApprovalStatus;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

type OptionalKeys<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & Pick<ProfileRow, "id">;
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      history_chapters: {
        Row: HistoryChapterRow;
        Insert: OptionalKeys<
          HistoryChapterRow,
          | "epistemic_note"
          | "published"
          | "sort_order"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<HistoryChapterRow>;
        Relationships: [];
      };
      initiatives: {
        Row: InitiativeRow;
        Insert: OptionalKeys<
          InitiativeRow,
          | "showcase"
          | "epistemic_note"
          | "featured_on_home"
          | "home_order"
          | "external_href"
          | "stack"
          | "cover_media_id"
          | "sections"
          | "approval_status"
          | "is_public"
          | "submitted_by"
          | "reviewed_by"
          | "reviewed_at"
          | "display_order"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<InitiativeRow>;
        Relationships: [];
      };
      archive_items: {
        Row: ArchiveItemRow;
        Insert: OptionalKeys<
          ArchiveItemRow,
          | "year"
          | "context_note"
          | "historical_record"
          | "chapter_number"
          | "usage_authorized"
          | "authorization_note"
          | "provenance"
          | "confirmation_degree"
          | "exif_stripped"
          | "sensitive_content_checked"
          | "storage_bucket"
          | "storage_path"
          | "file_mime_type"
          | "is_published"
          | "display_order"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<ArchiveItemRow>;
        Relationships: [];
      };
      chapter_initiatives: {
        Row: ChapterInitiativeRow;
        Insert: ChapterInitiativeRow;
        Update: Partial<ChapterInitiativeRow>;
        Relationships: [];
      };
      chapter_archive_items: {
        Row: ChapterArchiveItemRow;
        Insert: ChapterArchiveItemRow;
        Update: Partial<ChapterArchiveItemRow>;
        Relationships: [];
      };
      initiative_relations: {
        Row: InitiativeRelationRow;
        Insert: InitiativeRelationRow;
        Update: Partial<InitiativeRelationRow>;
        Relationships: [];
      };
      archive_initiative_links: {
        Row: ArchiveInitiativeLinkRow;
        Insert: ArchiveInitiativeLinkRow;
        Update: Partial<ArchiveInitiativeLinkRow>;
        Relationships: [];
      };
      initiative_submissions: {
        Row: InitiativeSubmissionRow;
        Insert: OptionalKeys<
          InitiativeSubmissionRow,
          | "id"
          | "external_href"
          | "stack"
          | "sections"
          | "epistemic"
          | "epistemic_note"
          | "status"
          | "admin_notes"
          | "approved_initiative_slug"
          | "reviewed_by"
          | "reviewed_at"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<InitiativeSubmissionRow>;
        Relationships: [];
      };
      member_registrations: {
        Row: MemberRegistrationRow;
        Insert: OptionalKeys<
          MemberRegistrationRow,
          | "id"
          | "target_initiative_slug"
          | "target_pillar"
          | "contact_phone"
          | "territory"
          | "availability"
          | "privacy_consent"
          | "status"
          | "admin_notes"
          | "reviewed_by"
          | "reviewed_at"
          | "created_at"
          | "updated_at"
        >;
        Update: Partial<MemberRegistrationRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      approve_initiative_submission: {
        Args: {
          p_submission_id: string;
          p_admin_notes?: string | null;
        };
        Returns: string;
      };
    };
  };
};

export type CreateInitiativeSubmissionInput = {
  proposedSlug: string;
  title: string;
  eyebrow: string;
  kind: InitiativeKind;
  pillar: ProjectPillar;
  territory: Territory;
  yearLabel: string;
  proposedStatus: InitiativeStatus;
  externalHref?: string;
  stack?: string;
  summary: string;
  sections?: InitiativeSections;
  epistemic?: EpistemicLevel;
  epistemicNote?: string;
};

export type CreateMemberRegistrationInput = {
  submissionType: MemberSubmissionType;
  targetInitiativeSlug?: string | null;
  targetPillar?: ProjectPillar | null;
  fullName: string;
  contactEmail: string;
  contactPhone?: string;
  territory?: string;
  motivation: string;
  availability?: string;
  privacyConsent: true;
};

export type UpsertChapterInput = {
  number: number;
  code: string;
  anchor_id: string;
  title: string;
  period_label: string;
  timeline_mark: string;
  summary: string;
  narrative: string[];
  epistemic: EpistemicLevel;
  epistemic_note?: string | null;
  published: boolean;
  sort_order?: number;
};

export type UpsertInitiativeInput = {
  slug: string;
  title: string;
  eyebrow: string;
  kind: InitiativeKind;
  pillar: ProjectPillar;
  showcase?: ShowcaseTag | null;
  territory: Territory;
  year_label: string;
  status: InitiativeStatus;
  epistemic: EpistemicLevel;
  epistemic_note?: string | null;
  featured_on_home: boolean;
  home_order?: number | null;
  external_href?: string | null;
  stack?: string | null;
  summary: string;
  cover_media_id?: string | null;
  sections: InitiativeSections;
  approval_status: ApprovalStatus;
  is_public: boolean;
  display_order?: number;
};

export type UpsertArchiveInput = {
  id: string;
  title: string;
  project_slug: string;
  event_group_id: string;
  event_group_label: string;
  year: number | null;
  year_display: string;
  territory: Territory;
  category: ArchiveCategory;
  caption: string;
  context_note?: string | null;
  epistemic: EpistemicLevel;
  historical_record: boolean;
  chapter_number: number | null;
  aspect_hint: "portrait" | "landscape" | "square" | "wide";
  media: MediaOrigin;
  usage_authorized: boolean;
  authorization_note: string | null;
  provenance: string | null;
  confirmation_degree: ConfirmationDegree;
  exif_stripped: boolean;
  sensitive_content_checked: boolean;
  storage_bucket?: string | null;
  storage_path?: string | null;
  file_mime_type?: string | null;
  is_published: boolean;
  display_order?: number;
};

export type UploadArchiveAssetInput = {
  file: File;
  id: string;
  title: string;
  projectSlug: string;
  eventGroupId: string;
  eventGroupLabel: string;
  year: number | null;
  yearDisplay: string;
  territory: Territory;
  category: ArchiveCategory;
  caption: string;
  contextNote?: string;
  epistemic: EpistemicLevel;
  historicalRecord: boolean;
  chapterNumber?: number | null;
  aspectHint: "portrait" | "landscape" | "square" | "wide";
  width?: number;
  height?: number;
  usageAuthorized: boolean;
  authorizationNote: string;
  provenance: string;
  confirmationDegree: ConfirmationDegree;
  sensitiveContentChecked: boolean;
  isPublished: boolean;
  displayOrder?: number;
};

export type AdminChapterLinksSnapshot = {
  chapterInitiatives: ChapterInitiativeRow[];
  chapterArchiveItems: ChapterArchiveItemRow[];
  initiativeRelations: InitiativeRelationRow[];
  archiveInitiativeLinks: ArchiveInitiativeLinkRow[];
};
