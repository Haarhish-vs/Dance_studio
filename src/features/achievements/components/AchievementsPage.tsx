import { Award, BookOpenCheck, Images, Sparkles } from "lucide-react";
import type {
  Achievement,
  AchievementCategory,
  AchievementsPageData,
} from "@/features/achievements/data";
import { achievementGalleryPhotos } from "@/features/achievements/data";
import AchievementsPhotoGallery from "@/features/achievements/components/AchievementsPhotoGallery";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";

function AchievementCard({ achievement }: { achievement: Achievement }) {
  const image =
    achievement.cover_image_url ?? achievement.images[0]?.image_url ?? null;
  const details = [
    achievement.awarding_body,
    achievement.achievement_date || achievement.year?.toString(),
    achievement.recipient_name,
  ].filter((value): value is string => Boolean(value));

  return (
    <article className="achievement-card">
      {image ? (
        <AdjustedImage
          adjustments={
            achievement.images[0]?.image_adjustments ??
            achievement.image_adjustments
          }
          alt={achievement.title}
          className="achievement-card__image"
          loading="lazy"
          src={image}
        />
      ) : (
        <div aria-label="Achievement photo placeholder" className="achievement-card__placeholder">
          <Award aria-hidden="true" size={36} strokeWidth={1.3} />
          <span>Photograph coming soon</span>
        </div>
      )}
      <div className="achievement-card__body">
        <div className="achievement-card__meta">
          {achievement.category_name && (
            <span>{achievement.category_name}</span>
          )}
          {details.length > 0 && <span>{details.join(" · ")}</span>}
        </div>
        <h3>{achievement.title}</h3>
        {achievement.description && <p>{achievement.description}</p>}
        {achievement.supporting_text && (
          <p className="achievement-card__supporting">
            {achievement.supporting_text}
          </p>
        )}
        {achievement.recognition_details && (
          <details className="achievement-card__details">
            <summary>Recognition details</summary>
            <p>{achievement.recognition_details}</p>
          </details>
        )}
        {achievement.images.length > 1 && (
          <a className="achievement-card__gallery-link" href="#photo-gallery">
            View {achievement.images.length} photographs
          </a>
        )}
      </div>
    </article>
  );
}

function AchievementSection({
  category,
  achievements,
  icon,
}: {
  category: AchievementCategory;
  achievements: Achievement[];
  icon: "award" | "certificate" | "journey";
}) {
  const Icon =
    icon === "certificate" ? BookOpenCheck : icon === "journey" ? Images : Award;

  return (
    <section
      aria-labelledby={`achievement-section-${category.id}`}
      className="achievement-section"
      id={`category-${category.slug}`}
    >
      <div className="achievement-section-heading">
        <span className="achievement-section-heading__icon">
          <Icon aria-hidden="true" size={23} strokeWidth={1.5} />
        </span>
        <p className="achievement-eyebrow">Sri Abinayas</p>
        <h2 id={`achievement-section-${category.id}`}>{category.name}</h2>
        {category.description && <p>{category.description}</p>}
      </div>
      {achievements.length > 0 ? (
        <div className="achievement-cards">
          {achievements.map((achievement) => (
            <AchievementCard achievement={achievement} key={achievement.id} />
          ))}
        </div>
      ) : (
        <div className="achievement-section-empty">
          <Sparkles aria-hidden="true" size={22} />
          <p>No recognitions have been published in this section yet.</p>
        </div>
      )}
    </section>
  );
}

function categoryIcon(category: AchievementCategory) {
  if (category.slug === "certificates-recognitions") return "certificate";
  if (category.slug === "journey-memories") return "journey";
  return "award";
}

export default function AchievementsPage({
  data,
}: {
  data: AchievementsPageData;
}) {
  const photos = achievementGalleryPhotos(data.achievements);
  const heroImage =
    photos[0]?.image_url ??
    data.achievements.find((achievement) => achievement.cover_image_url)
      ?.cover_image_url ??
    null;
  const heroAdjustment =
    photos[0]?.image_adjustments ??
    data.achievements.find((achievement) => achievement.cover_image_url)
      ?.image_adjustments ??
    null;

  return (
    <>
      <Navbar activePage="achievements" />
      <main className="achievements-page">
        <section
          aria-labelledby="achievements-title"
          className="achievements-hero"
        >
          <div className="achievements-hero__copy">
            <p className="achievement-eyebrow">Sri Abinayas · Our story</p>
            <h1 id="achievements-title">Achievements &amp; Recognitions</h1>
            <p className="achievements-hero__lead">
              A collection of the awards, certificates and moments shared with us
              on our journey.
            </p>
            <a className="achievements-hero__link" href="#achievement-highlights">
              Explore recognitions <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="achievements-hero__photo">
            {heroImage ? (
              <AdjustedImage
                adjustments={heroAdjustment}
                alt="Sri Abinayas achievement display"
                src={heroImage}
              />
            ) : (
              <div className="achievements-hero__placeholder">
                <Award aria-hidden="true" size={54} strokeWidth={1.2} />
                <span>Achievement photographs</span>
              </div>
            )}
            <span className="achievements-hero__photo-label">
              Awards · Certificates · Memories
            </span>
          </div>
        </section>

        <div className="achievements-intro">
          <span className="achievements-intro__line" />
          <p>
            Every recognition has its own story. Browse the photographs and
            details curated by Sri Abinayas.
          </p>
          <span className="achievements-intro__line" />
        </div>

        <div id="achievement-highlights">
          {data.categories.map((category) => (
            <AchievementSection
              achievements={data.achievements.filter(
                (achievement) => achievement.category_id === category.id,
              )}
              category={category}
              icon={categoryIcon(category)}
              key={category.id}
            />
          ))}
        </div>

        <AchievementsPhotoGallery categories={data.categories} photos={photos} />
      </main>
      <Footer />
    </>
  );
}
