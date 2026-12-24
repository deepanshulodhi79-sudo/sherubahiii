const crypto = require("crypto");
const nodemailer = require("nodemailer");

function stripHtml(html) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    senderName,
    gmailId,
    appPassword,
    subject,
    message,
    recipient,
    isHtml,
    replyTo,
  } = req.body;

  if (!gmailId || !appPassword || !recipient || !subject || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const cleanGmail = gmailId.trim().toLowerCase();
    const cleanPass = appPassword.replace(/\s+/g, "");
    const cleanRecipient = recipient.trim().toLowerCase();
    const senderDomain = cleanGmail.split("@")[1] || "gmail.com";

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: cleanGmail,
        pass: cleanPass,
      },
    });

    const namePart = cleanRecipient.split("@")[0].replace(/[._-]+/g, " ");
    const personalize = (str) =>
      str
        .replace(/\{\{name\}\}/g, namePart)
        .replace(/\{\{email\}\}/g, cleanRecipient);

    const finalSubject = personalize(subject).trim();
    const finalMessage = personalize(message).trim();
    const messageId = `<${crypto.randomUUID()}@${senderDomain}>`;

    const mailOptions = {
      messageId,
      from: senderName
        ? `"${senderName.replace(/"/g, "")}" <${cleanGmail}>`
        : cleanGmail,
      to: cleanRecipient,
      replyTo: (replyTo || cleanGmail).trim(),
      subject: finalSubject,
      headers: {
        "X-Mailer": "NodeMailer-SMTP",
        "Auto-Submitted": "auto-generated",
      },
    };

    if (isHtml) {
      mailOptions.html = finalMessage;
      mailOptions.text = stripHtml(finalMessage);
    } else {
      mailOptions.text = finalMessage;
      mailOptions.html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#1e293b;">${finalMessage
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>")}</div>`;
    }

    const info = await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, id: info.messageId });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to send" });
  }
};
