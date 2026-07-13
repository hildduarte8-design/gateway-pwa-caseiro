import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export function uploadFotoPerfil(bufferImagem, clienteId, extensaoSegura) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: process.env.APP_NAME || 'sistema-cobrancas/perfis',
        public_id: `cliente_${clienteId}`,
        overwrite: true,
        format: extensaoSegura, // 👈 NOVO: Força o Cloudinary a salvar com a extensão real, matando o vírus!
        transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(bufferImagem);
  });
}