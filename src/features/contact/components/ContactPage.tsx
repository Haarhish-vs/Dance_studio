"use client";

import { useState, type FormEvent } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

type ContactFormValues = {
  customer_name: string;
  email: string;
  phone_number: string;
  subject: string;
  message: string;
};

type FormNotice = { type: "success" | "error"; message: string };

const initialValues: ContactFormValues = {
  customer_name: "",
  email: "",
  phone_number: "",
  subject: "",
  message: "",
};

function getErrorMessage(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }

  return undefined;
}

export default function ContactPage() {
  const [values, setValues] = useState(initialValues);
  const [notice, setNotice] = useState<FormNotice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field: keyof ContactFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setNotice(null);

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(values),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(payload) ??
            "We could not send your enquiry. Please try again.",
        );
      }

      setValues(initialValues);
      setNotice({
        type: "success",
        message: "Thank you. Your enquiry has been sent.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "We could not send your enquiry. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Navbar activePage="contact" />
      <main className="contact-page">
        <header className="contact-page__hero">
          <p>Sri Abinayas · Contact</p>
          <h1>We would love to hear from you</h1>
          <span>
            Send us your enquiry and our team will get back to you.
          </span>
        </header>
        <section aria-label="Send an enquiry" className="contact-page__content">
          <div className="contact-page__intro">
            <p className="contact-page__eyebrow">Get in touch</p>
            <h2>How can we help?</h2>
            <p>
              Ask us about our classes, costume rentals, wedding planning or
              other services. Include a phone number so we can respond.
            </p>
          </div>
          <form className="contact-page__form" onSubmit={submitEnquiry}>
            <label>
              Your name
              <input
                autoComplete="name"
                maxLength={120}
                name="customer_name"
                onChange={(event) =>
                  updateField("customer_name", event.currentTarget.value)
                }
                required
                value={values.customer_name}
              />
            </label>
            <label>
              Phone number
              <input
                autoComplete="tel"
                maxLength={20}
                name="phone_number"
                onChange={(event) =>
                  updateField("phone_number", event.currentTarget.value)
                }
                required
                type="tel"
                value={values.phone_number}
              />
            </label>
            <label>
              Email <span>(optional)</span>
              <input
                autoComplete="email"
                maxLength={254}
                name="email"
                onChange={(event) =>
                  updateField("email", event.currentTarget.value)
                }
                type="email"
                value={values.email}
              />
            </label>
            <label>
              Subject <span>(optional)</span>
              <input
                maxLength={160}
                name="subject"
                onChange={(event) =>
                  updateField("subject", event.currentTarget.value)
                }
                value={values.subject}
              />
            </label>
            <label className="contact-page__message">
              Your message
              <textarea
                maxLength={2000}
                minLength={10}
                name="message"
                onChange={(event) =>
                  updateField("message", event.currentTarget.value)
                }
                required
                rows={6}
                value={values.message}
              />
            </label>
            {notice && (
              <p
                aria-live="polite"
                className={`contact-page__notice contact-page__notice--${notice.type}`}
                role={notice.type === "error" ? "alert" : "status"}
              >
                {notice.message}
              </p>
            )}
            <button disabled={isSubmitting} type="submit">
              {isSubmitting ? "Sending…" : "Send enquiry"}
            </button>
          </form>
        </section>
      </main>
      <Footer />
    </>
  );
}
