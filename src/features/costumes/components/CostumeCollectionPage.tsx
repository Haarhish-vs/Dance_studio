import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flag,
  Gem,
  Grid2X2,
  Image as ImageIcon,
  PackageCheck,
  ShieldCheck,
  Shirt,
  Sparkles,
  UsersRound,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AdjustedImage from "@/components/shared/AdjustedImage";
import {
  costumeAvailabilityStatus,
  type CostumeCollectionData,
  type CostumeCollectionType,
  type CostumeItem,
} from "@/features/costumes/data";

type Theme = {
  title: string;
  eyebrow: string;
  description: string;
  bannerLabel: string;
  facts: Array<{ label: string; Icon: typeof Sparkles }>;
  cardPath: string;
};

const themes: Record<CostumeCollectionType, Theme> = {
  fancy_dress: {
    title: "Fancy Dress Rental",
    eyebrow: "Costumes for Every Occasion",
    description:
      "Find a costume for school events, cultural programmes and special occasions. Browse the collection and enquire about availability.",
    bannerLabel: "Find the perfect look for your next event",
    facts: [
      { label: "Wide Collection", Icon: Sparkles },
      { label: "All Age Groups", Icon: UsersRound },
      { label: "Well Maintained", Icon: ShieldCheck },
      { label: "Rental Basis", Icon: CalendarDays },
    ],
    cardPath: "/fancy-dress",
  },
  bharatham_costumes: {
    title: "Bharatham Costume Rental",
    eyebrow: "Traditional Costumes for Classical Dance",
    description:
      "A premium collection of authentic Bharatanatyam costumes with complete accessories, perfect for performances, competitions and cultural events.",
    bannerLabel: "Graceful costumes for every performance",
    facts: [
      { label: "Traditional designs", Icon: Gem },
      { label: "Costume set details", Icon: PackageCheck },
      { label: "Well Maintained", Icon: ShieldCheck },
      { label: "Flexible Rental Period", Icon: CalendarDays },
    ],
    cardPath: "/bharatham-costumes",
  },
};

function costumeImage(costume: CostumeItem) {
  const primaryImage = costume.images.find((image) => image.is_primary);
  const image = costume.cover_image_url
    ? null
    : primaryImage ?? costume.images[0];
  return {
    src: costume.cover_image_url ?? image?.image_url ?? null,
    adjustments: costume.cover_image_url
      ? costume.image_adjustments
      : image?.image_adjustments ?? null,
  };
}

function costumeHref(type: CostumeCollectionType, slug: string) {
  const collectionPath =
    type === "fancy_dress" ? "/fancy-dress" : "/bharatham-costumes";
  return `${collectionPath}/${encodeURIComponent(slug)}`;
}

function categoryIcon(name: string) {
  const value = name.toLowerCase();
  if (/myth|god|epic|traditional/.test(value)) return Gem;
  if (/leader|national|freedom|fighter/.test(value)) return Flag;
  if (/profession|doctor|teacher/.test(value)) return Shirt;
  if (/animal|nature|pet/.test(value)) return UsersRound;
  if (/bharatham|dance|performance/.test(value)) return Sparkles;
  return Gem;
}

function CostumeCard({
  costume,
  collectionType,
}: {
  costume: CostumeItem;
  collectionType: CostumeCollectionType;
}) {
  const image = costumeImage(costume);
  const status = costumeAvailabilityStatus(costume.availability_status);
  const statusLabel =
    status === "available"
      ? "Available"
      : status === "rented"
        ? "Currently rented"
        : status === "maintenance"
          ? "Under maintenance"
          : "Unavailable";

  return (
    <article className="costume-card">
      <Link
        aria-label={`View details for ${costume.name}`}
        className="costume-card__image-link"
        href={costumeHref(collectionType, costume.slug)}
      >
        {image.src ? (
          <AdjustedImage
            adjustments={image.adjustments}
            alt={costume.name}
            loading="lazy"
            src={image.src}
          />
        ) : (
          <span className="costume-card__placeholder">
            <ImageIcon aria-hidden="true" size={40} strokeWidth={1} />
            <span>Photograph coming soon</span>
          </span>
        )}
        {costume.is_featured && (
          <span className="costume-card__featured">
            <Sparkles aria-hidden="true" size={13} />
            Featured
          </span>
        )}
      </Link>
      <div className="costume-card__body">
        <p className="costume-card__category">{costume.category_name}</p>
        <h3>
          <Link href={costumeHref(collectionType, costume.slug)}>
            {costume.name}
          </Link>
        </h3>
        {costume.description && (
          <p className="costume-card__description">{costume.description}</p>
        )}
        <div className="costume-card__facts">
          {costume.age_group && (
            <span>
              <UsersRound aria-hidden="true" size={14} />
              {costume.age_group}
            </span>
          )}
          {costume.gender && (
            <span>
              <CheckCircle2 aria-hidden="true" size={14} />
              {costume.gender}
            </span>
          )}
        </div>
        <div className="costume-card__footer">
          <span
            className={`costume-status costume-status--${status}`}
            title={statusLabel}
          >
            <span aria-hidden="true" />
            {statusLabel}
          </span>
          <Link
            className="button-gold costume-card__details"
            href={costumeHref(collectionType, costume.slug)}
          >
            View Details <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function CollectionFacts({ theme }: { theme: Theme }) {
  return (
    <div className="costume-collection__facts">
      {theme.facts.map(({ label, Icon }) => (
        <div className="costume-collection__fact" key={label}>
          <Icon aria-hidden="true" size={21} strokeWidth={1.6} />
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

export default function CostumeCollectionPage({
  collectionType,
  data,
  selectedCategorySlug,
}: {
  collectionType: CostumeCollectionType;
  data: CostumeCollectionData;
  selectedCategorySlug?: string;
}) {
  const theme = themes[collectionType];
  const selectedCategory = data.categories.find(
    (category) => category.slug === selectedCategorySlug,
  );
  const costumes = data.costumes.filter(
    (costume) =>
      !selectedCategory || costume.category_id === selectedCategory.id,
  );
  const heroCategory =
    (selectedCategory?.image_url ? selectedCategory : null) ??
    data.categories.find((category) => category.image_url) ??
    null;
  const heroCostume = data.costumes.find((costume) => costumeImage(costume).src);
  const heroImage = heroCategory?.image_url ?? (heroCostume ? costumeImage(heroCostume).src : null);
  const heroAdjustments =
    heroCategory?.image_adjustments ??
    (heroCostume ? costumeImage(heroCostume).adjustments : null);

  const bharathamSetDetails =
    collectionType === "bharatham_costumes"
      ? data.costumes
          .flatMap((costume) => costume.custom_fields)
          .filter((field) => /accessor|included|set|contains/i.test(field.label))
      : [];

  return (
    <>
      <Navbar activePage="services" />
      <main className="costume-collection">
        <section className="costume-collection__hero">
          <div className="costume-collection__hero-content">
            <p className="costume-collection__eyebrow">{theme.eyebrow}</p>
            <h1>{selectedCategory?.name ?? theme.title}</h1>
            <p className="costume-collection__hero-description">
              {selectedCategory?.description || theme.description}
            </p>
            <div className="costume-collection__hero-actions">
              <a className="button-gold" href="#costumes">
                Explore Collection <ArrowRight aria-hidden="true" size={16} />
              </a>
              <a className="button-outline" href="#rental-process">
                How to Enquire
              </a>
            </div>
            <div className="costume-collection__hero-note">
              <Clock3 aria-hidden="true" size={15} />
              <span>Availability is confirmed by our team</span>
            </div>
          </div>
          <div className="costume-collection__hero-art">
            {heroImage && (
              <AdjustedImage
                adjustments={heroAdjustments}
                alt=""
                aria-hidden="true"
                priority
                sizes="(max-width: 640px) 100vw, 50vw"
                src={heroImage}
              />
            )}
            {!heroImage && (
              <div aria-hidden="true" className="costume-collection__hero-placeholder">
                <Gem size={72} strokeWidth={1} />
                <span>{theme.bannerLabel}</span>
              </div>
            )}
            <span className="costume-collection__hero-seal" aria-hidden="true">
              <Sparkles size={17} />
              <span>Sri Abinayas</span>
            </span>
          </div>
        </section>

        <CollectionFacts theme={theme} />

        {collectionType === "bharatham_costumes" &&
          bharathamSetDetails.length > 0 && (
            <section className="costume-set-includes">
              <div>
                <p className="costume-collection__eyebrow">Thoughtful details</p>
                <h2>Costume Set Includes</h2>
                <p>
                  Details vary by costume. Check the costume page for its complete
                  list of included items.
                </p>
              </div>
              <ul>
                {bharathamSetDetails.slice(0, 8).map((field) => (
                  <li key={`${field.id}-${field.value}`}>
                    <CheckCircle2 aria-hidden="true" size={17} />
                    <span>{field.value}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

        <section className="costume-category-nav" aria-label="Costume categories">
          <div>
            <p className="costume-collection__eyebrow">Browse our collection</p>
            <h2>Choose a Category</h2>
          </div>
          <div className="costume-category-nav__links">
            <Link
              aria-current={!selectedCategory ? "page" : undefined}
              className={!selectedCategory ? "is-active" : ""}
              href={theme.cardPath}
            >
              <Grid2X2 aria-hidden="true" size={22} />
              <span>All Costumes</span>
            </Link>
            {data.categories.map((category) => (
              <Link
                aria-current={
                  selectedCategory?.id === category.id ? "page" : undefined
                }
                className={
                  selectedCategory?.id === category.id ? "is-active" : ""
                }
                href={`${theme.cardPath}?category=${encodeURIComponent(category.slug)}#costumes`}
                key={category.id}
              >
                {(() => {
                  const Icon = categoryIcon(category.name);
                  return <Icon aria-hidden="true" size={22} />;
                })()}
                <span>{category.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="costume-collection__catalogue" id="costumes">
          <div className="costume-collection__section-heading">
            <div>
              <p className="costume-collection__eyebrow">
                {selectedCategory ? "Category collection" : "Our collection"}
              </p>
              <h2>{selectedCategory?.name ?? "Featured Costumes"}</h2>
            </div>
            <span className="costume-collection__count">
              {costumes.length} {costumes.length === 1 ? "costume" : "costumes"}
            </span>
          </div>
          {costumes.length > 0 ? (
            <div className="costume-card-grid">
              {costumes.map((costume) => (
                <CostumeCard
                  collectionType={collectionType}
                  costume={costume}
                  key={costume.id}
                />
              ))}
            </div>
          ) : (
            <div className="costume-empty-state">
              <PackageCheck aria-hidden="true" size={42} strokeWidth={1.2} />
              <h3>No costumes to display yet</h3>
              <p>
                Published costumes in this collection will appear here. Please
                check back soon.
              </p>
              {selectedCategory && (
                <Link className="button-outline" href={theme.cardPath}>
                  Browse all costumes
                </Link>
              )}
            </div>
          )}
        </section>

        <section className="costume-rental-process" id="rental-process">
          <div>
            <p className="costume-collection__eyebrow">Simple and personal</p>
            <h2>How to Enquire</h2>
            <p>
              Choose a costume, submit your rental dates and contact details, and
              continue the conversation with our team on WhatsApp.
            </p>
          </div>
          <ol>
            <li>
              <span>01</span>
              <div>
                <strong>Browse the collection</strong>
                <p>Open any costume to see its details and availability.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Send your dates</strong>
                <p>Complete the booking enquiry with your contact details.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Confirm with our team</strong>
                <p>We will follow up to confirm availability and arrangements.</p>
              </div>
            </li>
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
