import { useState } from "react";

function CourseThumbnail({ image, title, className = "" }) {
  const [failedImage, setFailedImage] = useState("");
  const showImage = Boolean(image) && failedImage !== image;
  const fallbackLabel = title?.trim().slice(0, 2).toUpperCase() || "C";

  return (
    <div
      className={`relative isolate overflow-hidden bg-gradient-to-br from-indigo-100 via-slate-100 to-slate-300 ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center text-lg font-semibold uppercase tracking-wide text-slate-500/70"
      >
        {fallbackLabel}
      </div>
      {showImage ? (
        <img
          src={image}
          alt={`${title || "Course"} thumbnail`}
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedImage(image)}
        />
      ) : null}
    </div>
  );
}

export default CourseThumbnail;
