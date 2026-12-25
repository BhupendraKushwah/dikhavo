import cloudinary from "../configs/cloudinary.config.js";

export const uploadImage = (buffer, folder = "dikhavo") => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error) return reject(error);

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.end(buffer);
  });
};

export const deleteImage = async (data) => {
  if (!data) return;

  return cloudinary.uploader.destroy(data.publicId, {
    resource_type: "image",
  });
};
