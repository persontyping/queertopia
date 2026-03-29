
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

        <form key={formVersion} onSubmit={handleSubmit} className="mx-auto max-w-md space-y-4 rounded-lg border border-gray-300 bg-gray-100 p-6">
            <fieldset className="space-y-3">
                <legend className="sr-only">Hi</legend>

                <div>
                    <label

                        htmlFor="Say hi"
                        className="flex items-center justify-between gap-4 rounded border border-gray-300 bg-white p-3 text-sm font-medium shadow-sm transition-colors hover:bg-gray-50 has-checked:border-blue-600 has-checked:ring-1 has-checked:ring-blue-600"
                    >

                        <p className="text-gray-900">Say hi</p>

                        <input
                            type="radio"
                            name="intent"
                            value="say-hi"
                            id="say-hi"
                            className="sr-only"
                            checked={form.intent === "say-hi"}
                            onChange={handleChange}
                        />
                    </label>
                </div>

                <div>
                    <label
                        htmlFor="AskAQuestion"
                        className="flex items-center justify-between gap-4 rounded border border-gray-300 bg-white p-3 text-sm font-medium shadow-sm transition-colors hover:bg-gray-50 has-checked:border-blue-600 has-checked:ring-1 has-checked:ring-blue-600"
                    >
                        <p className="text-gray-700">Question</p>

                        <input
                            type="radio"
                            name="intent"
                            value="ask-a-question"
                            id="ask-a-question"
                            className="sr-only"
                            checked={form.intent === "ask-a-question"}
                            onChange={handleChange}
                        />
                    </label>
                </div>
                <div>
                    <label
                        htmlFor="AskAQuestion"
                        className="flex items-center justify-between gap-4 rounded border border-gray-300 bg-white p-3 text-sm font-medium shadow-sm transition-colors hover:bg-gray-50 has-checked:border-blue-600 has-checked:ring-1 has-checked:ring-blue-600"
                    >
                        <p className="text-gray-700">Got the tea</p>


                        <input
                            type="radio"
                            name="intent"
                            value="spill-the-tea"
                            id="spill-the-tea"
                            className="sr-only"
                            checked={form.intent === "spill-the-tea"}
                            onChange={handleChange}
                        />
                    </label>
                </div>

            </fieldset>
            <div>
                <label
                    className="block text-sm font-medium text-gray-900"
                    htmlFor="name"
                >
                    Name
                </label>

                <input
                    className="mt-1 w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:outline-none"
                    id="name"
                    type="text"
                    placeholder="Your name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={120}
                />
            </div>

            <div>
                <label
                    className="block text-sm font-medium text-gray-900"
                    htmlFor="email"
                >
                    Email
                </label>

                <input
                    className="mt-1 w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:outline-none"
                    id="email"
                    type="email"
                    placeholder="Your email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    maxLength={320}
                />
            </div>

            <div>
                <label
                    className="block text-sm font-medium text-gray-900"
                    htmlFor="message"
                >
                    Message
                </label>

                <textarea
                    className="mt-1 w-full resize-none rounded-lg border-gray-300 focus:border-indigo-500 focus:outline-none"
                    id="message"
                    placeholder="Your message"
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={8}
                />
            </div>
            <label
                htmlFor="upload (optional)"
                className="block rounded border border-gray-300 p-4 text-gray-900 shadow-sm sm:p-6"
            >
                <div className="flex items-center justify-center gap-4">
                    <span className="font-medium">Upload your file(s)</span>

                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="size-6"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M7.5 7.5h-.75A2.25 2.25 0 0 0 4.5 9.75v7.5a2.25 2.25 0 0 0 2.25 2.25h7.5a2.25 2.25 0 0 0 2.25-2.25v-7.5a2.25 2.25 0 0 0-2.25-2.25h-.75m0-3-3-3m0 0-3 3m3-3v11.25m6-2.25h.75a2.25 2.25 0 0 1 2.25 2.25v7.5a2.25 2.25 0 0 1-2.25 2.25h-7.5a2.25 2.25 0 0 1-2.25-2.25v-.75"
                        />
                    </svg>
                </div>

                <input
                    multiple
                    type="upload"
                    id="upload"
                    className="sr-only"
                    ref={fileInputRef}
                    name="attachment"
                    onChange={handleFileChange}
                    accept="image/*,audio/*,video/*,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.rtf"
                    hidden
                />
            </label>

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

    );
}