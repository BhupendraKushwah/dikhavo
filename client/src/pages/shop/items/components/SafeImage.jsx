import { useEffect, useState } from "react";

const SafeImage = ({
  src,
  alt = "",
  className = "size-full object-cover",
  fallback = null,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return fallback;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default SafeImage;
