import type { LegalDocument } from "./schema";

/* First versions, written to match what the website really does. The school should review both before launch. */

export const privacyDefaults: { document: LegalDocument } = {
  document: {
    title: "Privacy policy",
    updatedOn: "2026-12-29",
    body: `
<p>This policy explains what Coffee Corner does with the information you give us through this website.</p>
<h2>What we collect</h2>
<p>We only collect what you type into a form.</p>
<ul>
<li><strong>Enquiries:</strong> your name, email address, phone number if you add it, the course you are interested in, and your message.</li>
<li><strong>Appointments:</strong> your name, email address, phone number if you add it, how you prefer to be contacted, the time you choose, and your message.</li>
</ul>
<p>To stop abuse of the forms, we count how many are sent from the same internet address or email address. The count is stored in a scrambled form that we cannot read back.</p>
<h2>What we use it for</h2>
<p>We use your details to answer you and to arrange your visit. We do not sell them, and we do not add you to a mailing list.</p>
<h2>Who can see it</h2>
<p>Only Coffee Corner staff who handle enquiries and appointments. The companies that host this website, store its database and deliver its email process the information for us.</p>
<h2>How long we keep it</h2>
<p>We keep enquiries and appointments for as long as we need them to help you and to keep our records. You can ask us to delete yours at any time.</p>
<h2>Cookies and maps</h2>
<p>This website does not use advertising or tracking cookies. A sign-in cookie is used for our staff only.</p>
<p>The map on the contact page comes from Google. It loads only after you press “Show the map”, and Google’s own privacy policy then applies.</p>
<h2>Your choices</h2>
<p>You can ask to see, correct or delete the information we hold about you. Use the contact details on the <a href="/contact">contact page</a>.</p>`.trim(),
  },
};

export const termsDefaults: { document: LegalDocument } = {
  document: {
    title: "Terms and conditions",
    updatedOn: "2026-12-29",
    body: `
<p>These terms apply when you use this website. By using it, you agree to them.</p>
<h2>Course information</h2>
<p>We do our best to keep course details correct. Content, dates and schedules can change, so please confirm them with us before you make plans.</p>
<h2>Enquiries and appointments</h2>
<p>Sending an enquiry does not enrol you in a course. An appointment is a request until we confirm it by email. If you cannot come, please tell us so that someone else can use the time.</p>
<h2>Using the forms</h2>
<p>Please give correct details and do not use the forms for advertising or anything unlawful. We may ignore or remove messages that do.</p>
<h2>Content on this site</h2>
<p>The Coffee Corner name, logo, text and photographs belong to Coffee Corner or are used with permission. Please ask before you reuse them.</p>
<h2>Links to other sites</h2>
<p>Some pages link to websites we do not run. We are not responsible for what they contain.</p>
<h2>Questions</h2>
<p>If anything here is unclear, write to us through the <a href="/contact">contact page</a>.</p>`.trim(),
  },
};
