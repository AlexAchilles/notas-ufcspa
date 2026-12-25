import sharp from 'sharp';

for (const tamanho of [180, 192, 512]) {
  await sharp('public/logo.png')
    .resize(tamanho, tamanho, { fit: 'contain', background: '#ffffff' })
    .flatten({ background: '#ffffff' })
    .png()
    .toFile(`public/icone-${tamanho}.png`);
}