"use client";

import { CalendarDays, MessageCircle, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { calculateRentalDays } from "@/features/costumes/data";

type BookingFormState = {
  customer_name: string;
  age: string;
  gender: string;
  rental_start_date: string;
  rental_end_date: string;
  phone_number: string;
};

type ApiResponse = {
  error?: string;
  whatsappUrl?: string;
};

function currentLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readApiResponse(value: unknown): ApiResponse {
  if (typeof value !== "object" || value === null) return {};
  const error = "error" in value ? value.error : undefined;
  const whatsappUrl = "whatsappUrl" in value ? value.whatsappUrl : undefined;
  return {
    error: typeof error === "string" ? error : undefined,
    whatsappUrl:
      typeof whatsappUrl === "string" ? whatsappUrl : undefined,
  };
}

export default function CostumeBookingForm({
  costumeId,
  costumeName,
  available,
}: {
  costumeId: string;
  costumeName: string;
  available: boolean;
}) {
  const [today, setToday] = useState("");
  const [values, setValues] = useState<BookingFormState>({
    customer_name: "",
    age: "",
    gender: "",
    rental_start_date: "",
    rental_end_date: "",
    phone_number: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setToday(currentLocalDate());
  }, []);

  const rentalDays =
    values.rental_start_date && values.rental_end_date
      ? calculateRentalDays(values.rental_start_date, values.rental_end_date)
      : 0;

  function update<K extends keyof BookingFormState>(
    key: K,
    value: BookingFormState[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!available) {
      setError("This costume is currently unavailable for booking.");
      return;
    }
    if (rentalDays < 1) {
      setError("Please choose a valid rental date range.");
      return;
    }
    const phoneDigits = values.phone_number.replace(/\D/g, "");
    if (
      !/^\+?[0-9()\s-]{7,23}$/.test(values.phone_number) ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15
    ) {
      setError(
        "Enter a valid phone number using 8 to 15 digits. Formatting characters are accepted.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/costume-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          costume_id: costumeId,
          customer_name: values.customer_name,
          age: Number(values.age),
          gender: values.gender,
          phone_number: values.phone_number,
          rental_start_date: values.rental_start_date,
          rental_end_date: values.rental_end_date,
        }),
      });
      let rawBody: unknown = null;
      try {
        rawBody = await response.json();
      } catch {
        rawBody = null;
      }
      const body = readApiResponse(rawBody);
      if (!response.ok) {
        setError(
          body.error ??
            "Unable to submit your booking enquiry. Please try again.",
        );
        return;
      }

      if (!body.whatsappUrl) {
        setError("The booking was saved, but WhatsApp could not be opened.");
        return;
      }

      const redirect = new URL(body.whatsappUrl);
      if (
        redirect.protocol !== "https:" ||
        redirect.hostname !== "wa.me" ||
        !redirect.pathname.match(/^\/\d{8,15}$/)
      ) {
        setError("The booking service returned an invalid WhatsApp link.");
        return;
      }
      window.location.assign(redirect.toString());
    } catch {
      setError("Unable to reach the booking service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="costume-booking-title"
      className="costume-booking"
      id="book-costume"
    >
      <div className="costume-section-heading">
        <span aria-hidden="true" />
        <h2 id="costume-booking-title">Book This Costume</h2>
        <span aria-hidden="true" />
      </div>
      <p className="costume-booking__intro">
        Complete the details below. Your enquiry will be saved before WhatsApp opens.
      </p>
      {!available && (
        <p className="costume-booking__unavailable" role="status">
          This costume is not currently available for booking.
        </p>
      )}
      <form className="costume-booking__form" onSubmit={submit}>
        <label>
          <span>Customer name <b aria-hidden="true">*</b></span>
          <input
            autoComplete="name"
            maxLength={120}
            name="customer_name"
            onChange={(event) => update("customer_name", event.currentTarget.value)}
            required
            value={values.customer_name}
          />
        </label>
        <label>
          <span>Age <b aria-hidden="true">*</b></span>
          <input
            inputMode="numeric"
            max={60}
            min={3}
            name="age"
            onChange={(event) => update("age", event.currentTarget.value)}
            required
            type="number"
            value={values.age}
          />
        </label>
        <label>
          <span>Gender <b aria-hidden="true">*</b></span>
          <select
            name="gender"
            onChange={(event) => update("gender", event.currentTarget.value)}
            required
            value={values.gender}
          >
            <option disabled value="">
              Select gender
            </option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label>
          <span>Rental start date <b aria-hidden="true">*</b></span>
          <span className="costume-booking__date-input">
            <CalendarDays aria-hidden="true" size={17} />
            <input
              min={today || undefined}
              name="rental_start_date"
              onChange={(event) => {
                const startDate = event.currentTarget.value;
                update("rental_start_date", startDate);
                if (values.rental_end_date && values.rental_end_date < startDate) {
                  update("rental_end_date", "");
                }
              }}
              required
              type="date"
              value={values.rental_start_date}
            />
          </span>
        </label>
        <label>
          <span>Rental end date <b aria-hidden="true">*</b></span>
          <span className="costume-booking__date-input">
            <CalendarDays aria-hidden="true" size={17} />
            <input
              min={values.rental_start_date || today || undefined}
              name="rental_end_date"
              onChange={(event) =>
                update("rental_end_date", event.currentTarget.value)
              }
              required
              type="date"
              value={values.rental_end_date}
            />
          </span>
        </label>
        <label>
          <span>Number of rental days</span>
          <input
            aria-live="polite"
            readOnly
            value={rentalDays > 0 ? rentalDays : ""}
          />
          <small>Counted inclusively; same-day rental is 1 day.</small>
        </label>
        <label className="costume-booking__phone">
          <span>Phone number <b aria-hidden="true">*</b></span>
          <input
            autoComplete="tel"
            inputMode="tel"
            maxLength={24}
            name="phone_number"
            onChange={(event) => update("phone_number", event.currentTarget.value)}
            required
            value={values.phone_number}
          />
          <small>Enter 8 to 15 digits; common formatting characters are accepted.</small>
        </label>
        {error && (
          <p className="costume-booking__error" role="alert">
            {error}
          </p>
        )}
        <button
          className="button-gold costume-booking__submit"
          disabled={submitting || !available}
          type="submit"
        >
          <MessageCircle aria-hidden="true" size={18} />
          {submitting ? "Saving enquiry…" : "Book Now on WhatsApp"}
          <Send aria-hidden="true" size={16} />
        </button>
      </form>
      {error && (
        <p className="sr-only" aria-live="polite">
          Booking for {costumeName}: {error}
        </p>
      )}
    </section>
  );
}
