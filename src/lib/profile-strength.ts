import type { UserProfile } from "@/types/domain";

export interface UserProfileStrengthResult {
  score: number;
  level: "Starter" | "Growing" | "Strong" | "All-Star";
  missingTips: string[];
}

export function computeUserProfileStrength(
  user: Pick<
    UserProfile,
    | "role"
    | "name"
    | "companyName"
    | "avatarUrl"
    | "headline"
    | "bio"
    | "phone"
    | "address"
    | "city"
    | "slug"
    | "verificationStatus"
  >
): UserProfileStrengthResult {
  let score = 0;
  const missingTips: string[] = [];
  const isSeeker = user.role === "SEEKER";

  if (user.name?.trim()) score += 10;
  if (user.city?.trim()) score += 10;

  if (user.avatarUrl?.trim()) score += 15;
  else missingTips.push(isSeeker ? "Upload a profile photo" : "Upload your company logo / photo");

  if (user.headline?.trim()) score += 10;
  else missingTips.push("Add a 1-line headline");

  if (user.bio?.trim() && user.bio.trim().length >= 20) score += 15;
  else missingTips.push("Write a short About / Bio");

  if (user.phone?.trim()) score += 10;
  else missingTips.push("Add your phone number");

  if (user.address?.trim()) score += 10;
  else missingTips.push("Add your street address");

  if (user.verificationStatus === "VERIFIED") {
    score += 20;
  } else if (user.verificationStatus === "PENDING") {
    score += 10;
    missingTips.push("KYC review pending Admin approval");
  } else {
    missingTips.push("Upload ID/Business proof for Verified badge");
  }

  const clamped = Math.min(100, score);
  const level: UserProfileStrengthResult["level"] =
    clamped >= 90
      ? "All-Star"
      : clamped >= 70
      ? "Strong"
      : clamped >= 45
      ? "Growing"
      : "Starter";

  return { score: clamped, level, missingTips };
}
