"use client";

import { BilingualLegalShell } from "@/components/BilingualLegalShell";

export function TermsOfUseView() {
  return (
    <BilingualLegalShell
      titleEn="Terms of Use & Important Disclaimer"
      titleHi="उपयोग की शर्तें एवं महत्वपूर्ण अस्वीकरण"
      badgeEn="Independent Guidance Tool • Reference Estimates"
      badgeHi="स्वतंत्र शैक्षणिक मार्गदर्शन टूल"
      updatedAt="December 2026"
      renderContent={(lang) =>
        lang === "hi" ? (
          <>
            <section className="rounded-2xl border border-[#B47B2B]/50 bg-[#EFE6D5] p-5 dark:border-[#C8A97E]/40 dark:bg-[#1A100C]">
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#D4A359]">
                1. स्वतंत्र शैक्षणिक प्लेटफॉर्म (किसी सरकारी संस्था से संबद्ध नहीं)
              </h2>
              <p className="mt-2">
                <strong>AdmissionSarthi AI</strong> एक स्वतंत्र शैक्षणिक मार्गदर्शन और सूचनात्मक टूल है। यह प्लेटफॉर्म{" "}
                <strong>JoSAA, CSAB, NTA, AICTE या किसी भी राज्य DTE काउंसलिंग प्राधिकरण से संबद्ध, अनुमोदित या आधिकारिक रूप से जुड़ा हुआ नहीं है।</strong>
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                2. संदर्भ अनुमान व आधिकारिक पुष्टि की ज़िम्मेदारी
              </h2>
              <p className="mt-2">
                वेबसाइट पर दिखाए गए कॉलेज शुल्क, कट-ऑफ रैंक, प्लेसमेंट आंकड़े (LPA), छात्रवृत्ति राशि और सुरक्षा स्कोर पिछले वर्षों के रुझानों पर आधारित{" "}
                <strong>संदर्भ अनुमान (Reference Estimates)</strong> हैं। कोई भी एडमिशन निर्णय लेने, फीस जमा करने या चॉइस-फिलिंग लॉक करने से पहले छात्र एवं अभिभावक संबंधित आधिकारिक पोर्टल (JoSAA, CSAB, राज्य DTE अथवा कॉलेज की आधिकारिक वेबसाइट) पर अंतिम विवरण स्वयं सत्यापित करें।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                3. उचित उपयोग नीति (Fair Use &amp; Anti-Spam Clause)
              </h2>
              <p className="mt-2">
                सभी छात्रों के लिए सेवाएँ सुचारू रखने हेतु इस प्लेटफॉर्म पर{" "}
                <strong>ऑटोमेटेड बॉट स्क्रैपिंग (Bot Scraping), स्पैम अनुरोध, नकली पहचान या API दुरुपयोग सख्त वर्जित</strong> है। सुरक्षा हेतु हमारा प्लेटफॉर्म Cloudflare Turnstile और रेट-लिमिटिंग का उपयोग करता है।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                4. 100% निःशुल्क स्व-सहायता सेवा
              </h2>
              <p className="mt-2">
                AdmissionSarthi AI छात्रों के लिए एक स्व-सेवा शैक्षणिक टूल है। हम किसी भी कॉलेज में पैसे लेकर बैकडोर एडमिशन या गारंटीड सीट का दावा नहीं करते—सभी प्रवेश केवल मेरिट और आधिकारिक काउंसलिंग के माध्यम से ही होते हैं।
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="rounded-2xl border border-[#B47B2B]/50 bg-[#EFE6D5] p-5 dark:border-[#C8A97E]/40 dark:bg-[#1A100C]">
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#D4A359]">
                1. Independent Educational Guidance Tool (Non-Affiliation Notice)
              </h2>
              <p className="mt-2">
                <strong>AdmissionSarthi AI</strong> is an independent educational guidance and informational platform. It is{" "}
                <strong>
                  NOT affiliated with, endorsed by, or officially connected to JoSAA, CSAB, NTA, AICTE, or any state DTE counseling authority.
                </strong>
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                2. Reference Estimates Only — Verify on Official Portals
              </h2>
              <p className="mt-2">
                All college fees, opening/closing cutoffs, median placement figures, scholarship amounts, and safety scores presented on AdmissionSarthi AI are{" "}
                <strong>approximate reference estimates</strong> compiled for student planning. Users must independently verify final rules, fee schedules, and seat allotments directly on the linked official portals (JoSAA, CSAB, state DTE, or college websites) before making any admission or financial decision.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                3. Fair-Use Policy (No Bot Scraping or Automated Spam)
              </h2>
              <p className="mt-2">
                To keep this service fast and fair for genuine students,{" "}
                <strong>automated web scraping, bulk bot harvesting, rate-limit evasion, and automated alert spam are strictly prohibited.</strong>{" "}
                Requests are protected by Cloudflare Turnstile and Upstash Redis rate limiting, and abusive traffic may be blocked automatically.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                4. Merit-Only Self-Service Platform
              </h2>
              <p className="mt-2">
                AdmissionSarthi AI is a 100% free self-service guidance platform and does not guarantee admission outcomes or offer paid seat reservations outside official merit counseling processes.
              </p>
            </section>
          </>
        )
      }
    />
  );
}
