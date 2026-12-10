import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Shirt,
  UsersRound,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AdjustedImage from "@/components/shared/AdjustedImage";
import {
  costumeAvailabilityStatus,
  type CostumeCollectionType,
  type CostumeItem,
} from "@/features/costumes/data";
import CostumeBookingForm from "@/features/costumes/components/CostumeBookingForm";
import CostumeGallery from "@/features/costumes/components/CostumeGallery";

function collectionPath(collectionType: CostumeCollectionType) {
  return collectionType === "fancy_dress"
    ? "/fancy-dress"
    : "/bharatham-costumes";
}

function detailImage(costume: CostumeItem) {
  return (
    costume.cover_image_url ??
    costume.images.find((image) => image.is_primary)?.image_url ??
    costume.images[0]?.image_url ??
    null
  );
}

function detailValue(value: string | null) {
  return value?.trim() || "Confirm with our team";
}

export default function CostumeDetailPage({
  costume,
  collectionType,
}: {
  costume: CostumeItem;
  collectionType: CostumeCollectionType;
}) {
  const image = detailImage(costume);
  const status = costumeAvailabilityStatus(costume.availability_status);
  const available = status === "available";
  const statusLabel =
    status === "available"
      ? "Available to enquire"
      : status === "rented"
        ? "Currently rented"
        : status === "maintenance"
          ? "Under maintenance"
          : "Currently unavailable";
  const setFields = costume.custom_fields.filter((field) =>
    /accessor|included|contents|set items/i.test(field.label),
  );
  const otherFields = costume.custom_fields.filter(
    (field) =>
      !/accessor|included|contents|set items/i.test(field.label),
  );

  return (
    <>
      <Navbar activePage="services" />
      <main className="costume-detail">
        <div className="costume-detail__crumbs">
          <Link href={collectionPath(collectionType)}>
            <ArrowLeft aria-hidden="true" size={15} />
            {costume.category_name}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{costume.name}</span>
        </div>

        <section className="costume-detail__hero">
          <div className="costume-detail__hero-image">
            {image ? (
              <AdjustedImage
                adjustments={
                  costume.cover_image_url
                    ? costume.image_adjustments
                    : costume.images.find((item) => item.is_primary)
                        ?.image_adjustments ??
                      costume.images[0]?.image_adjustments ??
                      null
                }
                alt={costume.name}
                src={image}
              />
            ) : (
              <div className="costume-detail__placeholder">
                <Shirt aria-hidden="true" size={64} strokeWidth={1} />
                <span>Costume photographs will be added soon</span>
              </div>
            )}
            <span className={`costume-status costume-status--${status}`}>
              <span aria-hidden="true" />
              {statusLabel}
            </span>
          </div>
          <div className="costume-detail__hero-copy">
            <p className="costume-collection__eyebrow">
              {costume.category_name}
            </p>
            <h1>{costume.name}</h1>
            <p className="costume-detail__hero-description">
              {costume.description ||
                "Contact our team for costume details and availability for your event."}
            </p>
            <div className="costume-detail__quick-facts">
              <div>
                <UsersRound aria-hidden="true" size={18} />
                <span>
                  <small>Suitable age</small>
                  <strong>{detailValue(costume.age_group)}</strong>
                </span>
              </div>
              <div>
                <Shirt aria-hidden="true" size={18} />
                <span>
                  <small>Gender suitability</small>
                  <strong>{detailValue(costume.gender)}</strong>
                </span>
              </div>
              <div>
                <CalendarDays aria-hidden="true" size={18} />
                <span>
                  <small>Availability</small>
                  <strong>{statusLabel}</strong>
                </span>
              </div>
            </div>
            <a className="button-gold" href="#book-costume">
              Enquire About This Costume
              <ArrowRight aria-hidden="true" size={17} />
            </a>
            <p className="costume-detail__booking-note">
              <Clock3 aria-hidden="true" size={15} />
              Rental dates are confirmed by our team.
            </p>
          </div>
        </section>

        <section className="costume-detail__information">
          <div className="costume-detail__description">
            <p className="costume-collection__eyebrow">Costume overview</p>
            <h2>About This Costume</h2>
            <p>
              {costume.description ||
                "Details for this costume are being prepared. Please enquire with our team for more information."}
            </p>
          </div>
          <div className="costume-detail__specifications">
            <h2>Costume Details</h2>
            <dl>
              <div>
                <dt>Suitable age range</dt>
                <dd>{detailValue(costume.age_group)}</dd>
              </div>
              <div>
                <dt>Gender suitability</dt>
                <dd>{detailValue(costume.gender)}</dd>
              </div>
              <div>
                <dt>Availability</dt>
                <dd>{statusLabel}</dd>
              </div>
            </dl>
          </div>
        </section>

        {setFields.length > 0 && (
          <section className="costume-detail__included">
            <div className="costume-section-heading">
              <span aria-hidden="true" />
              <h2>Accessories &amp; Included Items</h2>
              <span aria-hidden="true" />
            </div>
            <ul>
              {setFields.map((field) => (
                <li key={field.id}>
                  <CheckCircle2 aria-hidden="true" size={18} />
                  <span>
                    <strong>{field.label}</strong>
                    {field.value && <span>{field.value}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {otherFields.length > 0 && (
          <section className="costume-detail__custom">
            <div className="costume-section-heading">
              <span aria-hidden="true" />
              <h2>More Details</h2>
              <span aria-hidden="true" />
            </div>
            <dl>
              {otherFields.map((field) => (
                <div key={field.id}>
                  <dt>{field.label}</dt>
                  <dd>{field.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section className="costume-detail__gallery">
          <div className="costume-section-heading">
            <span aria-hidden="true" />
            <h2>Costume Gallery</h2>
            <span aria-hidden="true" />
          </div>
          <CostumeGallery
            costumeName={costume.name}
            fallbackImage={costume.cover_image_url}
            fallbackAdjustments={costume.image_adjustments ?? null}
            images={costume.images}
          />
        </section>

        <CostumeBookingForm
          available={available}
          costumeId={costume.id}
          costumeName={costume.name}
        />

        <div className="costume-detail__back">
          <Link className="button-outline" href={collectionPath(collectionType)}>
            <ArrowLeft aria-hidden="true" size={16} />
            Browse More Costumes
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
