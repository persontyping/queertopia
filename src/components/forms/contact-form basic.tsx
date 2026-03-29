"use client";
import { useState } from "react";

const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;
const RETRY_READY_OFFSET_MS = 2000;

function getStartedAt() {
    return Date.now() - RETRY_READY_OFFSET_MS;
}

export default function ContactForm() {
    const [form, setForm] = useState({
        intent: "say-hi",
        name: "",
        email: "",
        message: "",
        website: "",
        startedAt: getStartedAt(),
    });
    const [attachment, setAttachment] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const [formVersion, setFormVersion] = useState(0);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;

        if (file && file.size > MAX_ATTACHMENT_BYTES) {
            setAttachment(null);
            setStatus("error");
            setErrorMessage("Attachment is too large. Maximum size is 50MB.");
            e.target.value = "";
            return;
        }

        setStatus("idle");
        setErrorMessage("");
        setAttachment(file);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formElement = e.currentTarget;
        setIsSubmitting(true);
        setStatus("idle");
        setErrorMessage("");

        try {
            const payload = new FormData(formElement);

            if (!payload.get("startedAt")) {
                payload.set("startedAt", String(form.startedAt));
            }

            if (attachment) {
                payload.set("attachment", attachment);
            }

            const res = await fetch("/api/contact", {
                method: "POST",
                body: payload,
            });

            if (!res.ok) {
                const data = (await res.json()) as { error?: string; detail?: string };
                const combinedMessage = data.detail
                    ? `${data.error ?? "Unable to send message."} (${data.detail})`
                    : data.error ?? "Unable to send message.";
                throw new Error(combinedMessage);
            }

            setStatus("success");
            formElement.reset();
            setForm({
                intent: "say-hi",
                name: "",
                email: "",
                message: "",
                website: "",
                startedAt: getStartedAt(),
            });
            setAttachment(null);
            setFormVersion((value) => value + 1);
        } catch (error) {
            setStatus("error");
            setErrorMessage(
                error instanceof Error ? error.message : "Unexpected error occurred."
            );
        } finally {
            setForm((prev) => ({ ...prev, startedAt: getStartedAt() }));
            setIsSubmitting(false);
        }
    };

    return (
        <section className="contact-form-container flex flex-col h-full w-full">
            <div className="px-4 py-4 border-2 border-green-400 rounded-md flex flex-col flex-1 min-h-0">
                <form key={formVersion} onSubmit={handleSubmit} className="w-full flex flex-col flex-1 gap-5 text-3xl min-h-0">
                    <div className="flex gap-9">
                        <label className="flex items-center gap-4">
                            <input
                                type="radio"
                                name="intent"
                                value="say-hi"
                                checked={form.intent === "say-hi"}
                                onChange={handleChange}
                                className="w-7 h-7 accent-[#b9ff66]"
                            />
                            <span className="justify-start text-3xl font-normal">
                                Say Hi
                            </span>
                        </label>
                        <label className="flex items-center gap-4">
                            <input
                                type="radio"
                                name="intent"
                                value="ask-a-question"
                                checked={form.intent === "ask-a-question"}
                                onChange={handleChange}
                                className="w-7 h-7 accent-[#b9ff66]"
                            />
                            <span className="justify-start text-3xl font-normal">
                                Ask a Question
                            </span>
                        </label>

                        <label className="flex items-center gap-4">
                            <input
                                type="radio"
                                name="intent"
                                value="spill-the-tea"
                                checked={form.intent === "spill-the-tea"}
                                onChange={handleChange}
                                className="w-7 h-7 accent-[#b9ff66]"
                            />
                            <span className="justify-start text-3xl font-normal">
                                Spill the tea..
                            </span>
                        </label>
                    </div>

                    <div className="w-full flex flex-col flex-1 min-h-0 gap-6">

                        <div className="w-full shrink-0">
                            <label className="contact-label text-3xl font-normal leading-7">
                                Name*
                            </label>
                            <input
                                placeholder="Name"
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                required
                                maxLength={120}
                                style={{ fontFamily: '"DM Sans", sans-serif' }} className="block w-full text-1xl rounded-md border bg-white/90 px-3 py-2 text-(--color-text-dark) shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-300/60"
                            />
                        </div>

                        <div className="w-full shrink-0">
                            <label className="contact-label dark:text-white text-3xl font-normal leading-7">
                                Email*
                            </label>
                            <input
                                placeholder="Email"
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                required
                                maxLength={320}
                                style={{ fontFamily: '"DM Sans", sans-serif' }} className="block w-full text-1xl rounded-md border bg-white/90 px-3 py-2 text-(--color-text-dark) shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-300/60"
                            />
                        </div>

                        <div className="w-full flex flex-col flex-1 min-h-0">
                            <label className="contact-label dark:text-white text-3xl font-normal leading-7">
                                Message*
                            </label>

                            <textarea
                                name="message"
                                value={form.message}
                                onChange={handleChange}
                                required
                                minLength={10}
                                maxLength={5000}
                                style={{ fontFamily: '"DM Sans", sans-serif' }} className="block w-full text-1xl rounded-md border bg-white/90 px-3 py-2 text-(--color-text-dark) shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-300/60"
                                placeholder="Message"
                                cols={40}
                                rows={10}
                            />
                        </div>

                        <div className="w-full shrink-0">
                            <label className="contact-label dark:text-white text-3xl font-normal leading-7">
                                Upload (optional)
                            </label>
                            <input
                                type="file"
                                name="attachment"
                                onChange={handleFileChange}
                                accept="image/*,audio/*,video/*,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.rtf"
                                className="block w-full text-lg rounded-md border bg-white/90 px-3 py-2 text-(--color-text-dark) shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-300/60"
                            />
                            <p className="mt-2 text-sm text-(--color-text-secondary)" style={{ fontFamily: '"DM Sans", sans-serif' }}>
                                Max 50MB. Accepted: images, music/audio, video, and documents.
                            </p>
                        </div>

                        <div
                            aria-hidden="true"
                            style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}
                        >
                            <input type="hidden" name="startedAt" value={String(form.startedAt)} readOnly />
                            <label htmlFor="website">Website</label>
                            <input
                                id="website"
                                name="website"
                                type="text"
                                value={form.website}
                                onChange={handleChange}
                                autoComplete="off"
                                tabIndex={-1}
                            />
                        </div>

                    </div>

                    {status === "success" ? (
                        <p className="rounded-md bg-green-50 px-3 py-2 text-3xl text-green-800">
                            Message sent. We will get back to you soon.
                        </p>
                    ) : null}

                    {status === "error" ? (
                        <p className="rounded-md bg-red-50 px-3 py-2 text-3xl text-red-700">
                            {errorMessage}
                        </p>
                    ) : null}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-9 py-5 text-3xl rounded-2xl text-white border-2 border-pink-600 font-normal leading-7 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isSubmitting ? "Sending..." : "Send Message"}
                    </button>

                </form>
            </div>
 
        </section>


    );
}


// .contact-form-container {
//   width: 100%;
//   height: 100%;

//   min-width: 350px;
//   min-height: 450px;

//   display: flex;
//   flex-direction: column;
// }

// /* Make inner wrapper stretch properly */
// .contact-form-container > div {
//   flex: 1 1 auto;
//   min-height: 0; /* critical for flex overflow */
//   display: flex;
//   flex-direction: column;
// }

// /* Form should fully fill available space */
// .contact-form-container form {
//   flex: 1 1 auto;
//   min-height: 0;
//   display: flex;
//   flex-direction: column;
// }

// /* Ensure textarea grows instead of breaking layout */
// .contact-form-container textarea {
//   flex: 1 1 auto;
//   min-height: 0;
// }

// .contact-form-container {
//   container-type: size;
//   container-name: contact-form;
//   min-width: 300px;
//   min-height: 400px;
//   max-width: 600px;
//   max-height: 500px;
//   margin: 0 auto;
// }