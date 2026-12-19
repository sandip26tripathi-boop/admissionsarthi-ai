import { Class12Status, DocumentItem, DocumentSlotType } from "@/types/edupath";

/**
 * Zero-Document DPDP Act 2023 Data Minimization Policy:
 * AdmissionSarthi AI does NOT require, upload, or store any photos, signatures,
 * marksheets, Aadhaar, domicile, category, income, or TC certificates on any server.
 * All browser-side photo/signature resizing runs strictly locally via HTML5 Canvas.
 */
export const ALWAYS_REQUIRED_SLOTS: DocumentSlotType[] = [];

export function isDocumentRequired(
  _slot: DocumentSlotType,
  _qualification: Class12Status
): boolean {
  void _slot;
  void _qualification;
  return false;
}

/**
 * Removes empty or placeholder document entries so nothing empty is kept in state.
 */
export function sanitizeUploadedDocuments(
  docs: DocumentItem[] | undefined | null
): DocumentItem[] {
  if (!Array.isArray(docs)) return [];
  return docs.filter(
    (d) =>
      Boolean(d?.doc_type) &&
      typeof d.file_name === "string" &&
      d.file_name.trim().length > 0 &&
      (d.file_size_bytes === undefined || d.file_size_bytes > 0)
  );
}

/**
 * Never blocks form submission on missing optional documents.
 */
export function validateSubmissionDocuments({
  qualification,
  documents,
  digilockerFetched = false,
}: {
  qualification: Class12Status;
  documents: DocumentItem[] | undefined | null;
  digilockerFetched?: boolean;
}): {
  ok: boolean;
  missingSlots: DocumentSlotType[];
  error_en?: string;
  error_hi?: string;
} {
  void qualification;
  void documents;
  void digilockerFetched;
  return { ok: true, missingSlots: [] };
}
