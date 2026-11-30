import { v2 as cloudinary } from 'cloudinary';
import { AppError } from '../utils/apiResponse.js';
import { env, isCloudinaryConfigured } from './env.js';

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

function streamUpload(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    stream.end(buffer);
  });
}

export async function uploadPrivateAsset(buffer, { publicId, resourceType = 'auto' }) {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      503,
      'STORAGE_UNAVAILABLE',
      'Cloudinary credentials are not configured on the server.'
    );
  }

  try {
    const result = await streamUpload(buffer, {
      folder: env.cloudinary.folder,
      public_id: publicId,
      type: 'private',
      resource_type: resourceType,
    });
    return {
      provider: 'cloudinary',
      storageKey: result.public_id,
      secureUrl: result.secure_url,
      resourceType: result.resource_type,
      deliveryType: 'private',
    };
  } catch (err) {
    const status = err?.http_code || 502;
    const message = err?.message || 'Cloudinary upload failed.';
    throw new AppError(status, 'STORAGE_ERROR', `Cloudinary error: ${message}`);
  }
}

export function getSignedPrivateUrl(storageKey, resourceType = 'image', deliveryType = 'private') {
  if (!isCloudinaryConfigured() || !storageKey) return null;
  return cloudinary.url(storageKey, {
    resource_type: resourceType,
    type: deliveryType || 'private',
    sign_url: deliveryType !== 'upload',
    secure: true,
  });
}
