import { NextRequest, NextResponse } from "next/server";

/**
 * Official portals (NTA JEE Main, CBSE, State Boards) require captcha, DOB, and/or OTP.
 * Automated fetching using only a roll number is NOT supported or fabricated.
 */
export async function POST(req: NextRequest) {
  void req;
  return NextResponse.json(
    {
      fetched: false,
      error:
        "Official portals (NTA JEE Main, CBSE, State Boards) require captcha, DOB, and/or OTP, so results cannot be auto-fetched using only a roll number. Please enter your declared percentile, CRL rank, or Class 12 % manually.",
      error_hi:
        "आधिकारिक पोर्टल (NTA JEE Main, CBSE, राज्य बोर्ड) में कैप्चा, जन्मतिथि व OTP अनिवार्य होता है, इसलिए केवल रोल नंबर से रिजल्ट ऑटो-फेच संभव नहीं है। कृपया अपना घोषित पर्सेंटाइल, CRL रैंक या 12वीं % मैन्युअल दर्ज करें।",
    },
    { status: 400 }
  );
}
