import { MapPin, Star } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { formatClassYearMajor } from "@/lib/format";
import type { Tables } from "@/lib/database.types";

type Profile = Pick<Tables<"profiles">, "full_name" | "avatar_path" | "class_year" | "major" | "campus_region" | "rating" | "rating_count">;

export const PROFILE_COLUMNS = "full_name, avatar_path, class_year, major, campus_region, rating, rating_count";
export const displayName = (name: string) => name || "Berkeley student";

/** Reviews come after v1, so for now this nearly always says "No ratings yet". */
export function Rating({ rating, count }: { rating: number; count: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Star aria-hidden className={count > 0 ? "size-4 fill-star text-star" : "size-4 text-muted-foreground"} />
      {count > 0 ? `${rating.toFixed(1)} (${count} ${count === 1 ? "rating" : "ratings"})` : "No ratings yet"}
    </span>
  );
}

export function ProfileDetails({ profile }: { profile: Profile }) {
  const name = displayName(profile.full_name);
  return (
    <section className="flex flex-col items-center gap-2 py-2 text-center">
      <Avatar name={name} path={profile.avatar_path} className="size-24 text-3xl" />
      <h1 className="text-2xl font-semibold break-words">{name}</h1>
      <p className="text-muted-foreground empty:hidden">{formatClassYearMajor(profile.class_year, profile.major)}</p>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {profile.campus_region && (
          <span className="inline-flex items-center gap-1">
            <MapPin aria-hidden className="size-4" />
            {profile.campus_region}
          </span>
        )}
        <Rating rating={profile.rating} count={profile.rating_count} />
      </p>
    </section>
  );
}
