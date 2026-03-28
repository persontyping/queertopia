"use client";
import { useState } from "react";

const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;

export default function ContactForm() {
    const [form, setForm] = useState({
        intent: "say-hi",
        name: "",
        email: "",
        message: "",
        website: "",
        startedAt: Date.now(),
    });
    const [attachment, setAttachment] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState("");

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setStatus("idle");
        setErrorMessage("");

        try {
            const payload = new FormData();
            payload.set("intent", form.intent);
            payload.set("name", form.name);
            payload.set("email", form.email);
            payload.set("message", form.message);
            payload.set("website", form.website);
            payload.set("startedAt", String(form.startedAt));

            if (attachment) {
                payload.set("attachment", attachment);
            }

            const res = await fetch("/api/contact", {
                method: "POST",
                body: payload,
            });

            if (!res.ok) {
                const data = (await res.json()) as { error?: string };
                throw new Error(data.error ?? "Unable to send message.");
            }

            setStatus("success");
            setForm({
                intent: "say-hi",
                name: "",
                email: "",
                message: "",
                website: "",
                startedAt: Date.now(),
            });
            setAttachment(null);
        } catch (error) {
            setStatus("error");
            setErrorMessage(
                error instanceof Error ? error.message : "Unexpected error occurred."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="contact-form-container flex flex-col h-full w-full">
            <div className="px-4 py-4 border-2 border-green-400 rounded-md flex flex-col flex-1 min-h-0">
                <form onSubmit={handleSubmit} className="w-full flex flex-col flex-1 gap-5 text-3xl min-h-0">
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