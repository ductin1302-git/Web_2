const CLOUD_NAME = "iejvqumu";
const API_KEY = "792371623858329";
const API_SECRET = "uhjx_vRSb7pFtytwv9vZuwVc3yE";
const ROOT_FOLDER = "Web_2";

const sha1 = async (message) => {
  const data = new TextEncoder().encode(message);
  const hash = await crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(hash)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

const signParams = async (params) => {
  const source = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return sha1(`${source}${API_SECRET}`);
};

const safeName = (name = "image") =>
  name
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "image";

export const uploadMediaToCloudinary = async (file, type = "products") => {
  const timestamp = Math.round(Date.now() / 1000);
  const targetFolder = type ? `${ROOT_FOLDER}/${type}` : ROOT_FOLDER;
  const publicId = `${safeName(type)}-${Date.now()}-${safeName(file?.name)}`;
  const params = {
    asset_folder: targetFolder,
    folder: targetFolder,
    overwrite: "true",
    public_id: publicId,
    timestamp,
  };
  const signature = await signParams(params);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", API_KEY);
  formData.append("asset_folder", params.asset_folder);
  formData.append("folder", params.folder);
  formData.append("overwrite", params.overwrite);
  formData.append("public_id", params.public_id);
  formData.append("timestamp", params.timestamp);
  formData.append("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Không upload được tệp lên Cloudinary");
  }

  const data = await response.json();
  return {
    url: data.secure_url,
    secureUrl: data.secure_url,
    publicId: data.public_id,
    resourceType: data.resource_type,
    format: data.format,
    name: file?.name || data.original_filename || publicId,
    type: file?.type || data.resource_type,
  };
};

export const uploadImageToCloudinary = async (file, type = "products") => {
  const result = await uploadMediaToCloudinary(file, type);
  return result.secureUrl;
};
