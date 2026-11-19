import { useEffect, useState } from "react";
import {
  Image as ImageIcon,
  Video,
  LoaderCircle,
  ExternalLink,
} from "lucide-react";

import {
  getIncidentEvidence,
  getEvidenceFileBlob,
} from "../services/evidenceService";

export default function IncidentEvidenceGallery({ incidentId }) {
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const objectUrls = [];

    async function loadEvidence() {
      try {
        setLoading(true);
        setError("");

        const items = await getIncidentEvidence(incidentId);

        const files = await Promise.all(
          items.map(async (item) => {
            const blob = await getEvidenceFileBlob(item.id);
            const url = URL.createObjectURL(blob);

            objectUrls.push(url);

            return {
              ...item,
              url,
            };
          })
        );

        if (active) {
          setEvidence(files);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load evidence.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvidence();

    return () => {
      active = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [incidentId]);

  if (loading) {
    return (
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <LoaderCircle size={14} className="animate-spin" />
        Loading attachments...
      </p>
    );
  }

  if (error) {
    return (
      <p className="mt-3 text-xs text-red-600">
        {error}
      </p>
    );
  }

  if (evidence.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
        <ImageIcon size={16} />
        Complaint Evidence ({evidence.length})
      </h4>

      <div className="flex flex-wrap gap-3">
        {evidence.map((item) => (
          <div
            key={item.id}
            className="w-32 overflow-hidden rounded-lg border border-slate-200 bg-white"
          >
            {item.content_type.startsWith("image/") ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Open image"
              >
                <img
                  src={item.url}
                  alt={item.original_filename}
                  className="h-24 w-full object-cover"
                />
              </a>
            ) : (
              <video
                src={item.url}
                controls
                preload="metadata"
                className="h-24 w-full bg-black object-contain"
              />
            )}

            <div className="p-2">
              <p
                className="truncate text-xs font-medium text-slate-700"
                title={item.original_filename}
              >
                {item.original_filename}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {(item.file_size / (1024 * 1024)).toFixed(2)} MB
              </p>

              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
              >
                <ExternalLink size={12} />
                Open
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}