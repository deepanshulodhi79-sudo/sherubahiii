const nodemailer = require("nodemailer");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { senderName, gmailId, appPassword, subject, message, recipient, isHtml } = req.body || {};

  if (!gmailId || !appPassword || !recipient || !subject || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const cleanGmail = String(gmailId).trim().toLowerCase();
    const cleanPass = String(appPassword).replace(/\s+/g, "");
    const cleanRecipient = String(recipient).trim().toLowerCase();

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: cleanGmail, pass: cleanPass },
    });

    const namePart = cleanRecipient.split("@")[0].replace(/[._-]+/g, " ");
    const personalize = (str) =>
      String(str)
        .replace(/\{\{name\}\}/g, namePart)
        .replace(/\{\{email\}\}/g, cleanRecipient);

    const bodyText = personalize(message).trim();

    const info = await transporter.sendMail({
      from: senderName ? `"${String(senderName).replace(/"/g, "")}" <${cleanGmail}>` : cleanGmail,
      to: cleanRecipient,
      subject: personalize(subject).trim(),
      ...(isHtml ? { html: bodyText } : { text: bodyText }),
    });

    return res.status(200).json({ success: true, id: info.messageId });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || "SMTP send failed",
      code: err?.code || null,
    });
  }
};
