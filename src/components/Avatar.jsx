export default function Avatar({ initials, color, size = "md", className = "", imageUrl }) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-16 w-16 text-base",
    xl: "h-24 w-24 text-xl",
  };

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt="Profile"
        className={`${sizes[size]} rounded-full object-cover shrink-0 ring-2 ring-white dark:ring-slate-950 ${className}`}
        onError={(e) => {
          // If the image fails to load, swap to an initials div
          e.currentTarget.replaceWith(
            Object.assign(document.createElement("div"), {
              className: `${sizes[size]} ${color ?? "bg-slate-200 text-slate-700"} rounded-full font-semibold flex items-center justify-center shrink-0 ${className}`,
              textContent: initials,
            })
          );
        }}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} ${color ?? "bg-slate-200 text-slate-700"} rounded-full font-semibold flex items-center justify-center shrink-0 ${className}`}
    >
      {initials}
    </div>
  );
}
