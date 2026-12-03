import { FormFieldConfig, TournamentItem } from "./types";

export const DEFAULT_SOLO_FORM_FIELDS: FormFieldConfig[] = [
  {
    id: "player_name",
    label: "Nama Player",
    placeholder: "Nama lengkap kamu",
    type: "text",
    required: true,
    enabled: true,
  },
  {
    id: "nickname",
    label: "Nickname Player (IGN)",
    placeholder: "Nickname di dalam game",
    type: "text",
    required: true,
    enabled: true,
  },
  {
    id: "uid",
    label: "No. UID Player",
    placeholder: "Contoh: 1234567890",
    type: "text",
    required: true,
    enabled: true,
  },
  {
    id: "whatsapp",
    label: "Nomor WA Aktif",
    placeholder: "0812xxxxxxxx",
    type: "tel",
    required: true,
    enabled: true,
  },
  {
    id: "role1",
    label: "Role 1",
    type: "radio",
    options: ["Midlane", "Jungle", "Clashlane", "Roam", "Farmlane"],
    required: true,
    enabled: true,
  },
  {
    id: "role2",
    label: "Role 2",
    type: "radio",
    options: ["Midlane", "Jungle", "Clashlane", "Roam", "Farmlane"],
    required: true,
    enabled: true,
  },
  {
    id: "ss_guild",
    label: "SS Join Guild In-Game Godlike",
    helper: "Kode Guild In-Game: 184913",
    type: "file",
    required: true,
    enabled: true,
  },
  {
    id: "ss_tiktok_jma",
    label: "SS Follow TikTok JMA",
    helper: "Upload 1 screenshot bukti follow TikTok @justmeagency (maks. 10 MB)",
    linkUrl: "https://www.tiktok.com/@justmeagency",
    linkLabel: "Follow @justmeagency",
    type: "file",
    required: true,
    enabled: true,
  },
  {
    id: "ss_tiktok_godlike",
    label: "SS Follow TikTok Godlikenovus",
    helper: "Upload 1 screenshot bukti follow TikTok @godlikenovus (maks. 10 MB)",
    linkUrl: "https://www.tiktok.com/@godlikenovus",
    linkLabel: "Follow @godlikenovus",
    type: "file",
    required: true,
    enabled: true,
  },
  {
    id: "agree_ninja",
    label: "Saya siap di-kick dari grup Godlike jika saya ninja",
    type: "checkbox",
    required: true,
    enabled: true,
  },
  {
    id: "agree_drama",
    label: "Saya siap di-kick jika saya drama",
    type: "checkbox",
    required: true,
    enabled: true,
  },
];

export const DEFAULT_TEAM_FORM_FIELDS: FormFieldConfig[] = [
  {
    id: "team_name",
    label: "Nama Tim",
    placeholder: "Contoh: Godlike Academy",
    type: "text",
    required: true,
    enabled: true,
  },
  {
    id: "captain_name",
    label: "Nama Kapten / PIC",
    placeholder: "Nama lengkap atau IGN kapten",
    type: "text",
    required: true,
    enabled: true,
  },
  {
    id: "whatsapp",
    label: "Nomor WA Aktif Kapten",
    placeholder: "0812xxxxxxxx",
    type: "tel",
    required: true,
    enabled: true,
  },
  {
    id: "members",
    label: "Daftar Pemain & UID",
    placeholder:
      "1. IGN Player 1 (UID)\n2. IGN Player 2 (UID)\n3. IGN Player 3 (UID)\n4. IGN Player 4 (UID)\n5. IGN Player 5 (UID)",
    type: "textarea",
    required: true,
    enabled: true,
  },
  {
    id: "ss_tiktok_jma",
    label: "SS Follow TikTok JMA",
    helper: "Upload screenshot bukti follow TikTok @justmeagency (maks. 10 MB)",
    linkUrl: "https://www.tiktok.com/@justmeagency",
    linkLabel: "Follow @justmeagency",
    type: "file",
    required: true,
    enabled: true,
  },
  {
    id: "ss_tiktok_godlike",
    label: "SS Follow TikTok Godlikenovus",
    helper: "Upload screenshot bukti follow TikTok @godlikenovus (maks. 10 MB)",
    linkUrl: "https://www.tiktok.com/@godlikenovus",
    linkLabel: "Follow @godlikenovus",
    type: "file",
    required: true,
    enabled: true,
  },
  {
    id: "notes",
    label: "Catatan Tambahan (Opsional)",
    placeholder: "Asal komunitas / catatan untuk panitia",
    type: "text",
    required: false,
    enabled: true,
  },
];

function enrichDefaultSocialLink(field: FormFieldConfig): FormFieldConfig {
  if (field.linkUrl) return field;
  const key = `${field.id} ${field.label}`.toLowerCase();
  if (key.includes("tiktok") && (key.includes("jma") || key.includes("justme"))) {
    return {
      ...field,
      linkUrl: "https://www.tiktok.com/@justmeagency",
      linkLabel: field.linkLabel || "Follow @justmeagency",
    };
  }
  if (key.includes("tiktok") && key.includes("godlike")) {
    return {
      ...field,
      linkUrl: "https://www.tiktok.com/@godlikenovus",
      linkLabel: field.linkLabel || "Follow @godlikenovus",
    };
  }
  return field;
}

export function resolveTournamentFormFields(
  tournament: TournamentItem
): FormFieldConfig[] {
  if (
    Array.isArray(tournament.customFields) &&
    tournament.customFields.length > 0
  ) {
    return tournament.customFields
      .filter((f) => f.enabled !== false)
      .map(enrichDefaultSocialLink);
  }
  return tournament.registrationType === "solo"
    ? DEFAULT_SOLO_FORM_FIELDS
    : DEFAULT_TEAM_FORM_FIELDS;
}
