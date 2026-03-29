"use client";
import { useRef, useState } from "react";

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
    const fileInputRef = useRef<HTMLInputElement>(null);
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
        <section>
            <form key={formVersion} onSubmit={handleSubmit}>
                <div>
                    <label>
                        <input
                            type="radio"
                            name="intent"
                            value="say-hi"
                            checked={form.intent === "say-hi"}
                            onChange={handleChange}
                        />
                        Say Hi

                    </label>
                    <label>
                        <input
                            type="radio"
                            name="intent"
                            value="ask-a-question"
                            checked={form.intent === "ask-a-question"}
                            onChange={handleChange} />

                        Ask a Question

                    </label>

                    <label>
                        <input
                            type="radio"
                            name="intent"
                            value="spill-the-tea"
                            checked={form.intent === "spill-the-tea"}
                            onChange={handleChange}
                        />
                        You got the tea..

                    </label>
                </div>

                <div>

                    <div>
                        <label>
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
                        />
                    </div>

                    <div>
                        <label>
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
                        />
                    </div>

                    <div>
                        <label>
                            Message*
                        </label>

                        <textarea
                            name="message"
                            value={form.message}
                            onChange={handleChange}
                            required
                            minLength={10}
                            maxLength={5000}
                            rows={8}
                            placeholder="Message"
                        />
                    </div>

                    <div>
                        <label>
                            Upload (optional)
                        </label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            name="attachment"
                            onChange={handleFileChange}
                            accept="image/*,audio/*,video/*,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.rtf"
                            hidden
                        />
                        <button className="btn"
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {attachment ? "Change file" : "Choose file"}
                        </button>
                        {attachment && (
                            <p>
                                {attachment.name}
                            </p>
                        )}
                        <p>
                            Max 50MB. Accepted: images, music/audio, video, and documents.
                        </p>
                    </div>

                    <div hidden aria-hidden="true">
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
                    <p>
                        Message sent. We will get back to you soon.
                    </p>
                ) : null}

                {status === "error" ? (
                    <p>
                        {errorMessage}
                    </p>
                ) : null}

                <button
                    type="submit"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? "Sending..." : "Send Message"}
                </button>

            </form>

        </section>


    );
}