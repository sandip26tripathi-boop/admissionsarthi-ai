"use client";

import { BilingualLegalShell } from "@/components/BilingualLegalShell";

export function PrivacyPolicyView() {
  return (
    <BilingualLegalShell
      titleEn="Privacy Policy (DPDP Act 2023 Data Minimization)"
      titleHi="गोपनीयता नीति (DPDP अधिनियम 2023 डेटा न्यूनीकरण)"
      badgeEn="DPDP Act 2023 Aligned • Zero File Server Storage"
      badgeHi="DPDP अधिनियम 2023 के अनुरूप • सुरक्षित डेटा"
      updatedAt="December 2026"
      renderContent={(lang) =>
        lang === "hi" ? (
          <>
            <p>
              AdmissionSarthi AI छात्रों और अभिभावकों की निजता का पूर्ण सम्मान करता है। हमारा प्लेटफॉर्म भारत के{" "}
              <strong>डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम (DPDP Act 2023)</strong> के डेटा न्यूनीकरण (Data Minimization) सिद्धांतों का पालन करता है।
            </p>

            <section className="rounded-2xl border border-[#1E6B52]/35 bg-[#1E6B52]/5 p-5 dark:bg-[#1E6B52]/10">
              <h2 className="text-lg font-extrabold text-[#1E6B52] dark:text-emerald-300">
                1. हम कौन-सा संवेदनशील डेटा सर्वर पर सेव नहीं करते हैं
              </h2>
              <p className="mt-2">
                <strong>AdmissionSarthi AI किसी भी सर्वर पर आधार नंबर (Aadhaar Number), छात्र की फोटो, हस्ताक्षर या शैक्षणिक मार्कशीट (PDF/इमेज) को न तो संग्रहित करता है, न अपलोड करके सेव करता है और न ही बेचता है।</strong> दस्तावेज़ जांच व आकार अनुकूलन केवल आपके ब्राउज़र सत्र में अस्थायी रूप से काम करता है।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                2. केवल कितना न्यूनतम डेटा सेव किया जाता है
              </h2>
              <p className="mt-2">
                केवल आपको सटीक कॉलेज सुझाव देने और निःशुल्क डेडलाइन/काउंसलिंग अलर्ट भेजने के लिए हम निम्न न्यूनतम विवरण सहेजते हैं:
              </p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5">
                <li>परीक्षा का नाम (Exam Name) व CRL / श्रेणी रैंक या पर्सेंटाइल</li>
                <li>श्रेणी (Category), लिंग (Gender), और गृह राज्य (Home State)</li>
                <li>वार्षिक फीस बजट (Budget) व पसंदीदा ब्रांच (Preferred Branches)</li>
                <li>लॉगिन व ईमेल अलर्ट हेतु ईमेल पता (Gmail) तथा वैकल्पिक Telegram Chat ID (यदि छात्र स्वयं जोड़ें)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                3. आपका डेटा अधिकार — 1-क्लिक स्थायी डिलीट (&ldquo;Delete My Data&rdquo;)
              </h2>
              <p className="mt-2">
                छात्र व अभिभावक अपने डेटा के पूर्ण मालिक हैं। आप डैशबोर्ड सेटिंग्स या वेबसाइट के फुटर में मौजूद{" "}
                <strong>&ldquo;Delete My Data&rdquo;</strong> बटन पर क्लिक करके अपनी सहेजी गई प्रोफाइल और काउंसलिंग रिपोर्ट को हमारे डेटाबेस से तुरंत और स्थायी रूप से हटा सकते हैं।
              </p>
            </section>

            <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-5 dark:border-amber-800 dark:bg-amber-950/40">
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#D4A359]">
                4. नाबालिग / 18 वर्ष से कम आयु के छात्रों हेतु नियम (Minor Consent Clause)
              </h2>
              <p className="mt-2">
                18 वर्ष से कम आयु के कक्षा 12वीं के छात्रों को यह प्लेटफॉर्म अपने{" "}
                <strong>माता-पिता या वैध अभिभावक (Parent / Guardian) की सहमति एवं मार्गदर्शन</strong> में ही उपयोग करना चाहिए।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                5. डेटा संरक्षण एवं शिकायत संपर्क
              </h2>
              <p className="mt-2">
                किसी भी गोपनीयता प्रश्न के लिए संपर्क करें: संदीप के. त्रिपाठी —{" "}
                <a href="mailto:ask.sandeepktripathi@gmail.com" className="font-bold text-[#1E6B52] underline dark:text-emerald-300">
                  ask.sandeepktripathi@gmail.com
                </a>{" "}
                | +91 9039757766 (भोपाल / नर्मदापुरम, मध्यप्रदेश)।
              </p>
            </section>
          </>
        ) : (
          <>
            <p>
              AdmissionSarthi AI respects the privacy of Class 12 students and parents. This platform follows the{" "}
              <strong>Data Minimization</strong> and purpose-limitation principles of India&apos;s{" "}
              <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong>.
            </p>

            <section className="rounded-2xl border border-[#1E6B52]/35 bg-[#1E6B52]/5 p-5 dark:bg-[#1E6B52]/10">
              <h2 className="text-lg font-extrabold text-[#1E6B52] dark:text-emerald-300">
                1. Zero Server Storage of Documents, Photos, Signatures, or Aadhaar
              </h2>
              <p className="mt-2">
                <strong>
                  AdmissionSarthi AI does NOT collect, store, or upload Aadhaar numbers, student photographs, candidate signatures, or academic marksheets on any server.
                </strong>{" "}
                Document format previews and image resizing are processed temporarily in your browser session and are never persisted on our servers or sold to third parties.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                2. Strictly Minimal Data Stored
              </h2>
              <p className="mt-2">
                Only the minimal academic and preference parameters required to compute personalized college recommendations and send requested alerts are stored:
              </p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5">
                <li>Exam name and CRL / category rank or percentile</li>
                <li>Category, gender, and home state (for quota &amp; scholarship matching)</li>
                <li>Annual fee budget cap and preferred engineering branches</li>
                <li>Authenticated email address (Gmail) and optional Telegram Chat ID (only if provided by the user)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                3. Your Rights — Instant &ldquo;Delete My Data&rdquo; Control
              </h2>
              <p className="mt-2">
                You retain full control over your stored records. You can permanently wipe your saved profile and counseling reports from our server anytime in one click using the{" "}
                <strong>&ldquo;Delete My Data&rdquo;</strong> button inside your dashboard settings or website footer.
              </p>
            </section>

            <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-5 dark:border-amber-800 dark:bg-amber-950/40">
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#D4A359]">
                4. Minor / Under-18 Student Protection Clause
              </h2>
              <p className="mt-2">
                In compliance with India&apos;s DPDP Act 2023, students under 18 years of age must use AdmissionSarthi AI strictly with{" "}
                <strong>parent or legal guardian consent and supervision</strong>.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                5. Grievance &amp; Data Protection Contact
              </h2>
              <p className="mt-2">
                For privacy or deletion inquiries, contact Sandeep K. Tripathi at{" "}
                <a href="mailto:ask.sandeepktripathi@gmail.com" className="font-bold text-[#1E6B52] underline dark:text-emerald-300">
                  ask.sandeepktripathi@gmail.com
                </a>{" "}
                or +91 9039757766 (Bhopal / Narmadapuram, Madhya Pradesh, India).
              </p>
            </section>
          </>
        )
      }
    />
  );
}
