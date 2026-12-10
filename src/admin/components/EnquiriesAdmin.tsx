"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCw, Trash2 } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { z } from "zod";
import { sendAdminMutation } from "@/admin/components/admin-api";

const enquiryStatuses = ["new", "contacted", "completed"] as const;
type EnquiryStatus = (typeof enquiryStatuses)[number];

const enquirySchema = z.object({
  id: z.string().uuid(),
  customer_name: z.string(),
  email: z.string().nullable(),
  phone_number: z.string(),
  subject: z.string().nullable(),
  message: z.string(),
  status: z.string().nullable(),
  admin_notes: z.string().nullable(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});

const enquiryListSchema = z
  .object({ enquiries: z.array(enquirySchema) })
  .strict();

type Enquiry = z.infer<typeof enquirySchema>;
type Notice = { type: "success" | "error"; message: string };

function getStatus(status: string | null): EnquiryStatus {
  return enquiryStatuses.find((value) => value === status) ?? "new";
}

async function getErrorMessage(response: Response, fallback: string) {
  try {
    const payload: unknown = await response.json();
    if (
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
    ) {
      return payload.error;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export default function EnquiriesAdmin() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);

  async function loadEnquiries() {
    setLoading(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/enquiries", {
        method: "GET",
        credentials: "same-origin",
      });
      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Unable to load enquiries."),
        );
      }

      const payload: unknown = await response.json();
      const parsed = enquiryListSchema.safeParse(payload);
      if (!parsed.success) {
        throw new Error("The server returned invalid enquiry data.");
      }

      setEnquiries(
        [...parsed.data.enquiries].sort(
          (a, b) =>
            new Date(b.created_at ?? 0).getTime() -
            new Date(a.created_at ?? 0).getTime(),
        ),
      );
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to load enquiries.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function updateEnquiry(
    enquiry: Enquiry,
    updates: { status?: EnquiryStatus; admin_notes?: string | null },
  ) {
    setSavingId(enquiry.id);
    setNotice(null);
    try {
      const adminNotes =
        updates.admin_notes !== undefined
          ? updates.admin_notes?.trim() || null
          : enquiry.admin_notes;
      await sendAdminMutation("/api/admin/enquiries", "PATCH", {
        id: enquiry.id,
        status: updates.status ?? getStatus(enquiry.status),
        admin_notes: adminNotes,
      });
      setEnquiries((current) =>
        current.map((item) =>
          item.id === enquiry.id
            ? {
                ...item,
                ...updates,
                status: updates.status ?? item.status,
                admin_notes: adminNotes,
              }
            : item,
        ),
      );
      setNotice({ type: "success", message: "Enquiry updated." });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to update enquiry.",
      });
    } finally {
      setSavingId(null);
    }
  }

  async function deleteEnquiry(enquiry: Enquiry) {
    if (!window.confirm("Permanently delete this enquiry?")) return;

    setSavingId(enquiry.id);
    setNotice(null);
    try {
      await sendAdminMutation("/api/admin/enquiries", "DELETE", {
        id: enquiry.id,
      });
      setEnquiries((current) =>
        current.filter((item) => item.id !== enquiry.id),
      );
      setNotice({ type: "success", message: "Enquiry deleted." });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete enquiry.",
      });
    } finally {
      setSavingId(null);
    }
  }

  useEffect(() => {
    void loadEnquiries();
  }, []);

  return (
    <main className="theme-page min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              className="mb-3 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
              href="/admin/dashboard"
            >
              <ArrowLeft aria-hidden="true" size={16} />
              Dashboard
            </Link>
            <h1 className="font-heading text-3xl text-accent sm:text-4xl">
              Customer Enquiries
            </h1>
            <p className="mt-2 text-sm text-muted">
              Review contact form submissions and update their status.
            </p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded border border-border px-4 py-2 text-accent hover:bg-accent/10 disabled:opacity-60"
            disabled={loading || savingId !== null}
            onClick={() => void loadEnquiries()}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={16} />
            Refresh
          </button>
        </div>

        {notice && (
          <p
            aria-live="polite"
            className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
              notice.type === "error"
                ? "border-red-500/40 bg-red-950/30 text-red-200"
                : "border-border bg-surface text-accent"
            }`}
            role={notice.type === "error" ? "alert" : "status"}
          >
            {notice.message}
          </p>
        )}

        {loading ? (
          <p
            aria-live="polite"
            className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-muted"
            role="status"
          >
            Loading enquiries…
          </p>
        ) : notice?.type === "error" && enquiries.length === 0 ? (
          <button
            className="rounded border border-border px-4 py-2 text-accent hover:bg-accent/10"
            onClick={() => void loadEnquiries()}
            type="button"
          >
            Try again
          </button>
        ) : enquiries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted">
            No customer enquiries found.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface">
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-sm font-semibold text-muted">
                    Customer
                  </th>
                  <th className="px-4 py-3 text-sm font-semibold text-muted">
                    Contact
                  </th>
                  <th className="px-4 py-3 text-sm font-semibold text-muted">
                    Subject
                  </th>
                  <th className="px-4 py-3 text-sm font-semibold text-muted">
                    Status
                  </th>
                  <th className="px-4 py-3 text-sm font-semibold text-muted">
                    Received
                  </th>
                  <th className="px-4 py-3 text-sm font-semibold text-muted">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enquiry) => {
                  const isExpanded = expandedId === enquiry.id;
                  const isSaving = savingId === enquiry.id;
                  const status = getStatus(enquiry.status);

                  return (
                    <Fragment key={enquiry.id}>
                      <tr
                        className="border-b border-border align-top hover:bg-surface/40"
                      >
                        <td className="px-4 py-4 text-sm text-ivory">
                          {enquiry.customer_name}
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <a
                            className="block text-accent hover:underline"
                            href={`tel:${enquiry.phone_number}`}
                          >
                            {enquiry.phone_number}
                          </a>
                          {enquiry.email && (
                            <a
                              className="mt-1 block text-muted hover:text-accent"
                              href={`mailto:${enquiry.email}`}
                            >
                              {enquiry.email}
                            </a>
                          )}
                        </td>
                        <td className="max-w-56 px-4 py-4 text-sm text-ivory">
                          {enquiry.subject || "No subject"}
                        </td>
                        <td className="px-4 py-4">
                          <label className="sr-only" htmlFor={`status-${enquiry.id}`}>
                            Status for {enquiry.customer_name}
                          </label>
                          <select
                            className="rounded border border-border bg-background px-2 py-2 text-sm text-ivory"
                            disabled={savingId !== null}
                            id={`status-${enquiry.id}`}
                            onChange={(event) =>
                              void updateEnquiry(enquiry, {
                                status: getStatus(event.currentTarget.value),
                              })
                            }
                            value={status}
                          >
                            {enquiryStatuses.map((value) => (
                              <option key={value} value={value}>
                                {value[0].toUpperCase() + value.slice(1)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-muted">
                          {enquiry.created_at
                            ? new Date(enquiry.created_at).toLocaleDateString(
                                undefined,
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                },
                              )
                            : "—"}
                        </td>
                        <td className="px-4 py-4">
                          <button
                            aria-expanded={isExpanded}
                            className="text-sm text-accent hover:underline"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : enquiry.id)
                            }
                            type="button"
                          >
                            {isExpanded ? "Hide details" : "View details"}
                          </button>
                          <button
                            aria-label={`Delete enquiry from ${enquiry.customer_name}`}
                            className="ml-3 text-red-300 hover:text-red-200 disabled:opacity-50"
                            disabled={savingId !== null}
                            onClick={() => void deleteEnquiry(enquiry)}
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={16} />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr
                          className="border-b border-border bg-surface/50"
                        >
                          <td className="px-4 py-5" colSpan={6}>
                            <div className="grid gap-5 md:grid-cols-2">
                              <div>
                                <h2 className="text-sm font-semibold text-accent">
                                  Message
                                </h2>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ivory">
                                  {enquiry.message}
                                </p>
                              </div>
                              <div>
                                <label
                                  className="text-sm font-semibold text-accent"
                                  htmlFor={`notes-${enquiry.id}`}
                                >
                                  Admin notes
                                </label>
                                <textarea
                                  className="mt-2 min-h-24 w-full rounded border border-border bg-background px-3 py-2 text-sm text-ivory"
                                  id={`notes-${enquiry.id}`}
                                  maxLength={2000}
                                  onChange={(event) =>
                                    setNotesDrafts((current) => ({
                                      ...current,
                                      [enquiry.id]: event.currentTarget.value,
                                    }))
                                  }
                                  value={
                                    notesDrafts[enquiry.id] ??
                                    enquiry.admin_notes ??
                                    ""
                                  }
                                />
                                <button
                                  className="mt-2 rounded border border-border px-3 py-2 text-sm text-accent hover:bg-accent/10 disabled:opacity-50"
                                  disabled={savingId !== null}
                                  onClick={() =>
                                    void updateEnquiry(enquiry, {
                                      admin_notes:
                                        notesDrafts[enquiry.id] ??
                                        enquiry.admin_notes ??
                                        "",
                                    })
                                  }
                                  type="button"
                                >
                                  {isSaving ? "Saving…" : "Save notes"}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            <p className="border-t border-border px-4 py-3 text-sm text-muted">
              Total enquiries: {enquiries.length}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
